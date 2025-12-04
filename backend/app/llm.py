import os
from langchain_openai import ChatOpenAI
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.language_models.chat_models import BaseChatModel

def get_llm() -> BaseChatModel:
    """
    Returns a configured LLM client based on available environment variables.
    Prioritizes OpenAI, then Gemini.
    """
    if os.getenv("GEMINI_API_KEY"):
        return ChatGoogleGenerativeAI(model="gemini-1.5-pro", temperature=0.0)

    if os.getenv("OPENAI_API_KEY"):
        return ChatOpenAI(model="gpt-4o", temperature=0.0)
    
    # Fallback or Error
    raise ValueError("No valid API key found. Please set OPENAI_API_KEY or GEMINI_API_KEY.")
