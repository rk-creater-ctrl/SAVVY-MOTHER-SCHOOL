#!/usr/bin/env python3
"""Sync 5-star Google reviews into data/google-reviews.json.

Supports two credential modes via GitHub Actions Secrets:
  1. Full Google Business Profile API (fetches all 5-star reviews with pagination):
     GBP_CLIENT_ID, GBP_CLIENT_SECRET, GBP_REFRESH_TOKEN, GBP_ACCOUNT_ID, GBP_LOCATION_ID
  2. Google Places API (New v1) fallback (simple 1-key setup, up to 5 Google reviews):
     GOOGLE_PLACES_API_KEY (and optional GOOGLE_PLACE_ID)
"""

from __future__ import annotations

import datetime as dt
import json
import os
import pathlib
import sys
import urllib.error
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_FILE = ROOT / "data" / "google-reviews.json"
DEFAULT_SEARCH_QUERY = "Savvy Mother International School Urrahat Rewa Madhya Pradesh"


def http_json(url: str, method: str = "GET", headers: dict | None = None, body: bytes | None = None) -> dict:
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_via_gbp() -> tuple[float | None, int | None, str | None, list[dict]]:
    client_id = os.getenv("GBP_CLIENT_ID", "").strip()
    client_secret = os.getenv("GBP_CLIENT_SECRET", "").strip()
    refresh_token = os.getenv("GBP_REFRESH_TOKEN", "").strip()
    account_id = os.getenv("GBP_ACCOUNT_ID", "").strip()
    location_id = os.getenv("GBP_LOCATION_ID", "").strip()
    if not all([client_id, client_secret, refresh_token, account_id, location_id]):
        return None, None, None, []

    token_payload = urllib.parse.urlencode(
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "refresh_token": refresh_token,
            "grant_type": "refresh_token",
        }
    ).encode("utf-8")
    token_res = http_json(
        "https://oauth2.googleapis.com/token",
        method="POST",
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        body=token_payload,
    )
    access_token = token_res.get("access_token")
    if not access_token:
        raise RuntimeError("Failed to obtain GBP OAuth access token")

    auth_headers = {"Authorization": f"Bearer {access_token}"}
    reviews: list[dict] = []
    overall_rating: float | None = None
    total_count: int | None = None
    page_token = ""

    for _ in range(20):
        qs = "pageSize=50" + (f"&pageToken={urllib.parse.quote(page_token)}" if page_token else "")
        api_url = f"https://mybusiness.googleapis.com/v4/accounts/{account_id}/locations/{location_id}/reviews?{qs}"
        data = http_json(api_url, headers=auth_headers)
        if overall_rating is None and data.get("averageRating") is not None:
            overall_rating = float(data["averageRating"])
        if total_count is None and data.get("totalReviewCount") is not None:
            total_count = int(data["totalReviewCount"])

        for rev in data.get("reviews", []):
            if rev.get("starRating") != "FIVE":
                continue
            comment = (rev.get("comment") or "").strip()
            # Clean GBP auto-translated suffix if present
            if "(Translated by Google)" in comment and "(Original)" in comment:
                comment = comment.split("(Original)")[0].replace("(Translated by Google)", "").strip()
            if not comment:
                continue
            reviewer = rev.get("reviewer") or {}
            author = (reviewer.get("displayName") or "Google Reviewer").strip()
            create_time = (rev.get("createTime") or "")[:10]
            reviews.append(
                {
                    "id": rev.get("reviewId") or f"gbp-{len(reviews)+1}",
                    "author": author,
                    "role": "Verified 5-Star Google Review",
                    "photoUrl": reviewer.get("profilePhotoUrl") or "",
                    "rating": 5,
                    "text": comment,
                    "relativeTime": create_time or "Google Review",
                    "source": "Google",
                }
            )
        page_token = data.get("nextPageToken") or ""
        if not page_token:
            break

    return overall_rating, total_count, None, reviews


def fetch_via_places() -> tuple[float | None, int | None, str | None, list[dict]]:
    api_key = os.getenv("GOOGLE_PLACES_API_KEY", "").strip()
    if not api_key:
        return None, None, None, []

    place_id = os.getenv("GOOGLE_PLACE_ID", "").strip()
    if not place_id:
        search_body = json.dumps({"textQuery": DEFAULT_SEARCH_QUERY}).encode("utf-8")
        search_res = http_json(
            "https://places.googleapis.com/v1/places:searchText",
            method="POST",
            headers={
                "Content-Type": "application/json",
                "X-Goog-Api-Key": api_key,
                "X-Goog-FieldMask": "places.id,places.displayName",
            },
            body=search_body,
        )
        places = search_res.get("places") or []
        if not places:
            raise RuntimeError("Could not resolve Google Place ID from text query")
        place_id = places[0]["id"]

    details_url = f"https://places.googleapis.com/v1/places/{urllib.parse.quote(place_id)}"
    data = http_json(
        details_url,
        headers={
            "X-Goog-Api-Key": api_key,
            "X-Goog-FieldMask": "rating,userRatingCount,googleMapsUri,reviews",
        },
    )
    overall_rating = float(data["rating"]) if data.get("rating") is not None else None
    total_count = int(data["userRatingCount"]) if data.get("userRatingCount") is not None else None
    place_url = data.get("googleMapsUri")
    reviews: list[dict] = []

    for idx, rev in enumerate(data.get("reviews", []), 1):
        if int(rev.get("rating") or 0) != 5:
            continue
        text_obj = rev.get("text") or rev.get("originalText") or {}
        comment = (text_obj.get("text") or "").strip()
        if not comment:
            continue
        author_info = rev.get("authorAttribution") or {}
        reviews.append(
            {
                "id": f"places-{idx}-{abs(hash(author_info.get('displayName', ''))) % 100000}",
                "author": (author_info.get("displayName") or "Parent Reviewer").strip(),
                "role": "Verified 5-Star Google Review",
                "photoUrl": author_info.get("photoUri") or "",
                "rating": 5,
                "text": comment,
                "relativeTime": rev.get("relativePublishTimeDescription") or "Google Review",
                "source": "Google",
            }
        )

    return overall_rating, total_count, place_url, reviews


def main() -> int:
    existing = json.loads(OUT_FILE.read_text(encoding="utf-8")) if OUT_FILE.exists() else {}

    gbp_rating, gbp_count, gbp_url, gbp_reviews = fetch_via_gbp()
    if gbp_reviews:
        overall_rating, total_count, place_url, live_reviews = gbp_rating, gbp_count, gbp_url, gbp_reviews
        mode = "Google Business Profile API"
    else:
        pl_rating, pl_count, pl_url, pl_reviews = fetch_via_places()
        if pl_reviews or pl_rating is not None:
            overall_rating, total_count, place_url, live_reviews = pl_rating, pl_count, pl_url, pl_reviews
            mode = "Google Places API"
        else:
            print("No Google review API secrets configured yet; keeping existing data/google-reviews.json.")
            return 0

    # Keep only 5-star reviews; merge existing curated/parent 5-star reviews if Places returned <= 5 items
    seen_texts = set()
    merged_five_star: list[dict] = []
    for item in live_reviews + (existing.get("reviews") or []):
        if int(item.get("rating") or 0) != 5:
            continue
        norm = " ".join((item.get("text") or "").lower().split())
        if not norm or norm in seen_texts:
            continue
        seen_texts.add(norm)
        merged_five_star.append(item)

    payload = {
        "source": mode,
        "overallRating": overall_rating if overall_rating is not None else existing.get("overallRating", 4.4),
        "totalReviewCount": total_count if total_count is not None else existing.get("totalReviewCount", 176),
        "placeUrl": place_url or existing.get("placeUrl", ""),
        "lastSyncedAt": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "onlyFiveStar": True,
        "reviews": merged_five_star,
    }
    OUT_FILE.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Synced {len(merged_five_star)} 5-star reviews via {mode}.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except urllib.error.HTTPError as err:
        print(f"HTTP error from Google API: {err.code} {err.reason}", file=sys.stderr)
        sys.exit(1)
