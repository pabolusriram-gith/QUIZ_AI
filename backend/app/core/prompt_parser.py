import re
from typing import Dict, List, Optional, Tuple


WORD_NUMBERS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5,
    "six": 6, "seven": 7, "eight": 8, "nine": 9, "ten": 10,
    "eleven": 11, "twelve": 12, "fifteen": 15, "twenty": 20,
    "twenty-five": 25, "twenty five": 25, "thirty": 30,
}


def extract_question_count(text: str) -> Optional[int]:
    """Extract an explicit requested question count (1..30) from natural-language prompt text."""
    if not text:
        return None

    # Digit pattern: "prepare 20 questions", "prepapre 15 ques", "20 mcqs", "generate 20 on math"
    digit_patterns = [
        r"(?:prepare|prepapre|prep|generate|genrate|create|make|write|build|give|need|want|ask)\s+(?:me\s+|us\s+)?(\d{1,2})\b",
        r"\b(\d{1,2})\s*(?:questions?|ques\.?|qns\.?|qs\.?|items?|problems?|mcqs?|msqs?|true[\s/\-]*false|fill[\s\-]*in[\s\-]*(?:the)?[\s\-]*blanks?|short[\s\-]*answers?)\b",
    ]
    for pat in digit_patterns:
        match = re.search(pat, text, re.IGNORECASE)
        if match:
            val = int(match.group(1))
            if 1 <= val <= 30:
                return val

    # Word number before question keyword: "twenty questions", "fifteen mcqs"
    word_alt = "|".join(re.escape(k) for k in sorted(WORD_NUMBERS.keys(), key=len, reverse=True))
    word_match = re.search(
        rf"\b({word_alt})\s+(?:questions?|ques\.?|qns\.?|items?|mcqs?|msqs?)\b",
        text,
        re.IGNORECASE,
    )
    if word_match:
        return WORD_NUMBERS.get(word_match.group(1).lower())

    return None


def extract_question_types(text: str) -> List[str]:
    """Detect explicitly requested question formats from a natural-language prompt."""
    if not text:
        return []
    lower = text.lower()
    detected: List[str] = []

    if re.search(r"\b(?:mcq|mcqs|multiple[\s\-]*choice)\b", lower):
        detected.append("multiple_choice")
    if re.search(r"\b(?:msq|msqs|multiple[\s\-]*select|multi[\s\-]*select|multiple[\s\-]*correct)\b", lower):
        detected.append("multiple_select")
    if re.search(r"\b(?:true[\s/\\\-]*(?:or)?[\s/\\\-]*false|true[\s/\\\-]*flase|t\s*/\s*f)\b", lower):
        detected.append("true_false")
    if re.search(r"\b(?:fill[\s\-]*in[\s\-]*(?:the)?[\s\-]*blanks?|fib|blanks?)\b", lower):
        detected.append("fill_in_the_blank")
    if re.search(r"\b(?:short[\s\-]*answers?|one[\s\-]*word)\b", lower):
        detected.append("short_answer")

    if not detected and re.search(r"\b(?:combination|mixed\s+types?|all\s+(?:question\s+)?types?|mix\s+of)\b", lower):
        return ["multiple_choice", "multiple_select", "true_false", "fill_in_the_blank"]

    return detected


def clean_topic_from_prompt(raw_prompt: str) -> str:
    """
    Strip command verbs, question counts, and format directives from a raw user prompt
    so the generator receives the clean academic subject/topic without meta-prompt leakage.
    """
    if not raw_prompt:
        return ""

    cleaned = raw_prompt.strip()

    # Strip leading action + optional count + optional format words + connector
    leading_cmd = re.compile(
        r"^(?:please\s+)?(?:can\s+you\s+|could\s+you\s+)?(?:prepare|prepapre|prep|generate|genrate|create|make|write|build|design|give\s+me|need)\s+"
        r"(?:a\s+|an\s+|some\s+|me\s+|us\s+)?"
        r"(?:\d{1,3}\s+)?"
        r"(?:easy|medium|hard|difficult|simple|basic|advanced|conceptual|scenario[\s\-]*based|mixed|combination\s+of\s+)?"
        r"(?:level\s+)?"
        r"(?:(?:mcq|msq|true[\s/]*false|fill[\s\-]*in[\s\-]*(?:the)?[\s\-]*blanks?|short[\s\-]*answer|multiple[\s\-]*(?:choice|select))[\s,&and]*)*"
        r"(?:questions?|ques\.?|qns\.?|quiz(?:zes)?|assessment|test|exam|items?)?\s*"
        r"(?:on|about|for|of|covering|regarding|from|related\s+to)?\s*[:\-]*\s*",
        re.IGNORECASE,
    )

    for _ in range(3):
        updated = leading_cmd.sub("", cleaned).strip()
        if updated == cleaned or not updated:
            break
        cleaned = updated

    # Strip leftover standalone phrases like "quiz on ", "questions on "
    cleaned = re.sub(
        r"^(?:a\s+|an\s+)?(?:quiz|test|questions?|mcqs?|msqs?)\s+(?:on|about|covering|for|of)\s+",
        "",
        cleaned,
        flags=re.IGNORECASE,
    ).strip()

    # Strip trailing "with combination of..." / "with MCQ, true/false..." format directives if topic precedes it
    cleaned = re.sub(
        r",?\s*(?:with\s+|using\s+|as\s+|having\s+|in\s+)?(?:(?:a\s+)?(?:combination|mix|mixture)\s+of\b|(?:mcqs?|msqs?|true[\s/]*false|true[\s/]*flase|fill[\s\-]*in[\s\-]*(?:the)?[\s\-]*blanks?|short[\s\-]*answers?|multiple[\s\-]*(?:choice|select))).*$",
        "",
        cleaned,
        flags=re.IGNORECASE,
    ).strip()

    cleaned = re.sub(r"^[\s:,\-._]+|[\s:,\-._]+$", "", cleaned).strip()

    # If stripping emptied everything, fall back to original trimmed prompt
    result = cleaned if len(cleaned) >= 2 else raw_prompt.strip()
    if result:
        result = result[0].upper() + result[1:]
    return result


def parse_prompt_intent(raw_prompt: Optional[str]) -> Dict[str, object]:
    """Parse count, question types, and cleaned academic topic from raw prompt text."""
    text = (raw_prompt or "").strip()
    return {
        "raw": text,
        "topic": clean_topic_from_prompt(text),
        "count": extract_question_count(text),
        "question_types": extract_question_types(text),
    }
