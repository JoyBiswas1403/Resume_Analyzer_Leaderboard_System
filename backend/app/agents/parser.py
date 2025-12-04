from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from ..llm import get_llm

PARSER_PROMPT = """
You are an expert Resume Parser. Extract the following information from the resume text below.
Return ONLY valid JSON.

Resume Text:
{text}

Output Schema:
{{
    "name": "Candidate Name",
    "email": "email@address.com",
    "skills": ["skill1", "skill2"],
    "experience": [
        {{ "role": "Job Title", "company": "Company Name", "years": 2, "details": "summary of role" }}
    ],
    "education": [
        {{ "degree": "Degree Name", "school": "School Name" }}
    ]
}}
"""

def get_parser_chain():
    llm = get_llm()
    prompt = ChatPromptTemplate.from_template(PARSER_PROMPT)
    return prompt | llm | JsonOutputParser()
