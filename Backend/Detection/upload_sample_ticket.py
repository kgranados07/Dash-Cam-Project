"""Upload a test ticket with sample.png to a running API.

Run from this directory with:
    python3 upload_sample_ticket.py

Pass --api-url to target a different server; the default is localhost.
"""
import argparse
from datetime import datetime
from pathlib import Path
import sys

from tickets import Ticket, post_ticket, post_ticket_evidence


SAMPLE_IMAGE = Path(__file__).with_name("sample.png")
MAX_EVIDENCE_BYTES = 5 * 1024 * 1024


def load_sample_as_jpeg(image_path):
    """Read the PNG sample and convert it to the JPEG required by the API."""
    if not image_path.is_file():
        raise FileNotFoundError(f"Sample image not found: {image_path}")

    try:
        import cv2
        import numpy as np
    except ImportError as exc:
        raise RuntimeError(
            "OpenCV and NumPy are required to convert sample.png to JPEG."
        ) from exc

    image = cv2.imdecode(
        np.frombuffer(image_path.read_bytes(), dtype=np.uint8),
        cv2.IMREAD_COLOR,
    )
    if image is None:
        raise ValueError(f"Could not decode sample image: {image_path}")

    encoded, jpeg = cv2.imencode(
        ".jpg", image, [int(cv2.IMWRITE_JPEG_QUALITY), 85]
    )
    if not encoded:
        raise RuntimeError(f"Could not convert sample image to JPEG: {image_path}")

    image_bytes = jpeg.tobytes()
    if len(image_bytes) > MAX_EVIDENCE_BYTES:
        raise ValueError("Converted sample image exceeds the API's 5 MB limit.")
    return image_bytes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--api-url",
        #default="https://dash-cam-project.onrender.com/tickets",
        default="http://localhost:3000/tickets",
        help="Ticket endpoint URL (default: local API; Render is not used by default)",
    )
    args = parser.parse_args()

    image_bytes = load_sample_as_jpeg(SAMPLE_IMAGE)
    ticket = Ticket(
        violation="Sample Test Violation",
        street_location="Sample Test Track",
        price=1.00,
        inrealtime=datetime.now().astimezone().isoformat(timespec="milliseconds"),
    )

    result = post_ticket(ticket, api_url=args.api_url)
    ticket_id = result.get("id") if isinstance(result, dict) else None
    if isinstance(ticket_id, bool) or not isinstance(ticket_id, int) or ticket_id <= 0:
        raise RuntimeError(f"Ticket API did not return a valid ticket ID: {result!r}")

    print(f"Created sample ticket {ticket_id}. Uploading evidence...")
    evidence_url = post_ticket_evidence(
        ticket_id,
        image_bytes,
        api_url=args.api_url,
    )
    print(f"Sample evidence uploaded: {evidence_url}")


if __name__ == "__main__":
    try:
        main()
    except (FileNotFoundError, RuntimeError, ValueError) as exc:
        print(f"Sample ticket upload failed: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
