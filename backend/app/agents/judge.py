from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from ..llm import get_llm

JUDGE_PROMPT = """
You are an expert Tech Recruiter and Resume Judge. 
Evaluate the resume below against the provided Job Description (JD).
If no JD is provided, evaluate it for a general Software Engineering role.

Resume Text:
{resume_text}

Job Description:
{jd_text}

Provide a score from 0-100 for each category and a list of specific improvements.
Return ONLY valid JSON.

Output Schema:
{{
    "scores": {{
        "match": 0-100,
        "impact": 0-100,
        "clarity": 0-100,
        "structure": 0-100,
        "total": 0-100
    }},
    "suggestions": [
        "Specific advice 1",
        "Specific advice 2"
    ]
}}
"""

def get_judge_chain():
    llm = get_llm()
    prompt = ChatPromptTemplate.from_template(JUDGE_PROMPT)
    return prompt | llm | JsonOutputParser()
