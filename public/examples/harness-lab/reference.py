"""One reference solution; no socket or external service is used."""


def parse_port(raw: str) -> int:
    if not isinstance(raw, str):
        raise TypeError("Port input must be a string")
    text = raw.strip()
    if not text or not text.isascii() or not text.isdecimal():
        raise ValueError("Port must contain ASCII digits only")
    value = int(text)
    if not 1 <= value <= 65535:
        raise ValueError("Port must be between 1 and 65535")
    return value
