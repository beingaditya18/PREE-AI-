"""
Ollama Service for PREE AI

This service handles communication with the local Ollama LLM instance,
providing AI-generated responses for student tutoring and teacher assistance.

Requirements: 13.1, 13.2, 13.3, 13.4, 17.1, 17.5
"""

import requests
import random
import logging
from typing import Dict, List, Optional
from datetime import datetime

# Configure logging
logger = logging.getLogger(__name__)


class OllamaService:
    """Service for interacting with local Ollama LLM."""
    
    def __init__(self, base_url: str = "http://localhost:11434", model: str = "llama3"):
        """
        Initialize Ollama service.
        
        Args:
            base_url: Ollama API endpoint (default: http://localhost:11434)
            model: Model name to use (default: llama3, alternative: mistral)
        """
        self.base_url = base_url
        self.model = model
        self.api_endpoint = f"{base_url}/api/generate"
    
    def generate_response(
        self, 
        prompt: str, 
        context_type: str = "general",
        system_prompt: Optional[str] = None,
        stream: bool = False
    ) -> Dict[str, any]:
        """
        Generate LLM response using Ollama.
        
        Args:
            prompt: User's question or query
            context_type: Type of interaction ('student_chat', 'teacher_assistant', 'rag_query', 'general')
            system_prompt: Optional system instructions to prepend
            stream: Whether to stream the response (default: False)
        
        Returns:
            Dictionary containing:
                - response: Generated text response
                - confidence_score: Mock confidence value (0.0-1.0)
                - model: Model name used
                - success: Boolean indicating if generation succeeded
                - error: Error message if generation failed
        
        Requirements: 13.1, 13.2, 13.3, 13.4, 17.1, 17.5
        """
        try:
            # Prepare the request payload
            payload = {
                "model": self.model,
                "prompt": prompt,
                "stream": stream
            }
            
            # Add system prompt if provided
            if system_prompt:
                payload["system"] = system_prompt
            
            # Make HTTP request to Ollama
            response = requests.post(
                self.api_endpoint,
                json=payload,
                timeout=60  # 60 second timeout
            )
            
            # Check if request was successful
            if response.status_code == 200:
                response_data = response.json()
                generated_text = response_data.get("response", "")
                
                # Generate mock confidence score
                confidence_score = self._generate_confidence_score(generated_text)
                
                return {
                    "response": generated_text,
                    "confidence_score": confidence_score,
                    "model": self.model,
                    "success": True,
                    "error": None
                }
            else:
                # Handle non-200 status codes
                error_msg = f"Ollama returned status code {response.status_code}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return self._error_response(error_msg)
                
        except requests.exceptions.ConnectionError as e:
            # Ollama is not running or not accessible
            # Requirement 17.1: Wrap Ollama calls in try-except with graceful fallback
            error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
            logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
            return self._error_response(error_msg)
            
        except requests.exceptions.Timeout as e:
            # Request timed out
            error_msg = "Request to Ollama timed out. Please try again."
            logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
            return self._error_response(error_msg)
            
        except Exception as e:
            # Catch-all for other errors
            # Requirement 17.5: Add error logging to all service methods
            error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
            logger.error(f"[{datetime.now()}] {error_msg}")
            return self._error_response(error_msg)
    
    def format_safe_tutoring_prompt(self, question: str) -> str:
        """
        Format prompt with safety guidelines for student tutoring.
        
        Enforces safe tutoring practices:
        - No direct exam answers
        - Provide stepwise hints
        - Explain concepts, don't solve problems directly
        
        Args:
            question: Student's question
        
        Returns:
            Formatted prompt with safety instructions
        
        Requirements: 13.2, 13.4
        """
        system_instructions = """You are an educational AI tutor for students. Follow these guidelines:

1. NEVER provide direct answers to exam questions or homework problems
2. Instead, provide stepwise hints that guide students to discover the answer themselves
3. Explain underlying concepts and principles
4. Ask guiding questions to help students think critically
5. Encourage students to work through problems independently
6. If a question seems like a test question, explain the concept but don't solve it
7. Be supportive and encouraging in your responses
8. Keep responses concise and focused on learning

Remember: Your goal is to help students LEARN, not to do their work for them."""
        
        formatted_prompt = f"""{system_instructions}

Student Question: {question}

Your Response:"""
        
        return formatted_prompt
    
    def format_rag_prompt(self, question: str, context_chunks: List[Dict[str, any]]) -> str:
        """
        Format prompt with retrieved context for RAG-based responses.
        
        Includes instructions to cite sources using [1], [2], [3] notation.
        
        Args:
            question: User's query
            context_chunks: List of retrieved chunks, each containing:
                - text: Chunk content
                - source_filename: Source document name
                - page_number: Page number in source
                - chunk_id: Unique identifier for citation
        
        Returns:
            Formatted prompt with context and citation instructions
        
        Requirements: 13.4
        """
        # Build context section from chunks
        context_section = "Context from your uploaded documents:\n\n"
        
        for idx, chunk in enumerate(context_chunks, start=1):
            source_info = f"[{idx}] From {chunk.get('source_filename', 'Unknown')} (Page {chunk.get('page_number', '?')})"
            chunk_text = chunk.get('text', '')
            context_section += f"{source_info}\n{chunk_text}\n\n"
        
        # Build the complete prompt
        formatted_prompt = f"""You are an AI assistant helping a student understand their study materials.

{context_section}

Instructions:
1. Answer the question using ONLY the information provided in the context above
2. Cite your sources using [1], [2], [3] notation when referencing specific information
3. If the context doesn't contain enough information to answer the question, say so
4. Be clear and educational in your explanations
5. Include multiple citations if you use information from multiple sources

Student Question: {question}

Your Response (remember to include citations):"""
        
        return formatted_prompt
        def generate(self, prompt: str, context: str = None, model: str = "llama2") -> str:
            """
            Generate basic AI response.

            This method provides a simple interface for generating AI responses
            using the specified prompt and optional context. It returns just the
            response text as a string (not a dictionary like generate_response).

            Args:
                prompt: The question or prompt to send to the LLM
                context: Optional context to include in the prompt
                model: Model name to use (default: llama2)

            Returns:
                String containing the AI-generated response

            Requirements: 2.6, 2.7
            """
            try:
                # Format the prompt using the student chat template
                if context:
                    formatted_prompt = f"""You are a helpful AI tutor. Answer the student's question clearly and concisely.
    {context}
    Question: {prompt}
    Answer:"""
                else:
                    formatted_prompt = f"""You are a helpful AI tutor. Answer the student's question clearly and concisely.
    Question: {prompt}
    Answer:"""

                # Prepare the request payload
                payload = {
                    "model": model,
                    "prompt": formatted_prompt,
                    "stream": False
                }

                # Make HTTP request to Ollama
                response = requests.post(
                    self.api_endpoint,
                    json=payload,
                    timeout=60
                )

                # Check if request was successful
                if response.status_code == 200:
                    response_data = response.json()
                    generated_text = response_data.get("response", "")
                    return generated_text
                else:
                    error_msg = f"Ollama returned status code {response.status_code}"
                    logger.error(f"[{datetime.now()}] {error_msg}")
                    return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.ConnectionError as e:
                error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.Timeout as e:
                error_msg = "Request to Ollama timed out. Please try again."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except Exception as e:
                error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

        def generate_with_rag(self, question: str, retrieved_chunks: List[str]) -> str:
            """
            Generate RAG-powered response using retrieved document chunks.

            This method formats the retrieved chunks into a context and generates
            an AI response that references the provided documents. Returns just the
            response text as a string.

            Args:
                question: The student's question
                retrieved_chunks: List of text chunks retrieved from the vector database

            Returns:
                String containing the RAG-powered AI response

            Requirements: 2.8
            """
            try:
                # Format the chunks into the Lumina RAG template
                context_parts = []
                for i, chunk in enumerate(retrieved_chunks[:3], 1):  # Use top 3 chunks
                    context_parts.append(f"{{chunk_{i}}}\n{chunk}")

                context_text = "\n\n".join(context_parts)

                formatted_prompt = f"""You are an AI assistant helping students understand their study materials.
    Use the following context from the student's documents to answer the question.

    Context:
    {context_text}

    Question: {question}
    Answer:"""

                # Prepare the request payload
                payload = {
                    "model": self.model,
                    "prompt": formatted_prompt,
                    "stream": False
                }

                # Make HTTP request to Ollama
                response = requests.post(
                    self.api_endpoint,
                    json=payload,
                    timeout=60
                )

                # Check if request was successful
                if response.status_code == 200:
                    response_data = response.json()
                    generated_text = response_data.get("response", "")
                    return generated_text
                else:
                    error_msg = f"Ollama returned status code {response.status_code}"
                    logger.error(f"[{datetime.now()}] {error_msg}")
                    return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.ConnectionError as e:
                error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.Timeout as e:
                error_msg = "Request to Ollama timed out. Please try again."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except Exception as e:
                error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

    
    def generate(self, prompt: str, context: str = None, model: str = "llama2") -> str:
        """
        Generate basic AI response.
        
        This method provides a simple interface for generating AI responses
        using the specified prompt and optional context. It returns just the
        response text as a string (not a dictionary like generate_response).
        
        Args:
            prompt: The question or prompt to send to the LLM
            context: Optional context to include in the prompt
            model: Model name to use (default: llama2)
        
        Returns:
            String containing the AI-generated response
        
        Requirements: 2.6, 2.7
        """
        try:
            # Format the prompt using the student chat template
            if context:
                formatted_prompt = f"""You are a helpful AI tutor. Answer the student's question clearly and concisely.
{context}
Question: {prompt}
Answer:"""
            else:
                formatted_prompt = f"""You are a helpful AI tutor. Answer the student's question clearly and concisely.
Question: {prompt}
Answer:"""
            
            # Prepare the request payload
            payload = {
                "model": model,
                "prompt": formatted_prompt,
                "stream": False
            }
            
            # Make HTTP request to Ollama
            response = requests.post(
                self.api_endpoint,
                json=payload,
                timeout=60
            )
            
            # Check if request was successful
            if response.status_code == 200:
                response_data = response.json()
                generated_text = response_data.get("response", "")
                return generated_text
            else:
                error_msg = f"Ollama returned status code {response.status_code}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."
                
        except requests.exceptions.ConnectionError as e:
            error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
            logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
            return "I apologize, but I'm currently unable to generate a response. Please try again later."
            
        except requests.exceptions.Timeout as e:
            error_msg = "Request to Ollama timed out. Please try again."
            logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
            return "I apologize, but I'm currently unable to generate a response. Please try again later."
            
        except Exception as e:
            error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
            logger.error(f"[{datetime.now()}] {error_msg}")
            return "I apologize, but I'm currently unable to generate a response. Please try again later."
    
    def generate_with_rag(self, question: str, retrieved_chunks: List[str]) -> str:
        """
        Generate RAG-powered response using retrieved document chunks.
        
        This method formats the retrieved chunks into a context and generates
        an AI response that references the provided documents. Returns just the
        response text as a string.
        
        Args:
            question: The student's question
            retrieved_chunks: List of text chunks retrieved from the vector database
        
        Returns:
            String containing the RAG-powered AI response
        
        Requirements: 2.8
        """
        try:
            # Format the chunks into the Lumina RAG template
            context_parts = []
            for i, chunk in enumerate(retrieved_chunks[:3], 1):  # Use top 3 chunks
                context_parts.append(f"{{chunk_{i}}}\n{chunk}")
            
            context_text = "\n\n".join(context_parts)
            
            formatted_prompt = f"""You are an AI assistant helping students understand their study materials.
Use the following context from the student's documents to answer the question.

Context:
{context_text}

Question: {question}
Answer:"""
            
            # Prepare the request payload
            payload = {
                "model": self.model,
                "prompt": formatted_prompt,
                "stream": False
            }
            
            # Make HTTP request to Ollama
            response = requests.post(
                self.api_endpoint,
                json=payload,
                timeout=60
            )
            
            # Check if request was successful
            if response.status_code == 200:
                response_data = response.json()
                generated_text = response_data.get("response", "")
                return generated_text
            else:
                error_msg = f"Ollama returned status code {response.status_code}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."
                
        except requests.exceptions.ConnectionError as e:
            error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
            logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
            return "I apologize, but I'm currently unable to generate a response. Please try again later."
            
        except requests.exceptions.Timeout as e:
            error_msg = "Request to Ollama timed out. Please try again."
            logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
            return "I apologize, but I'm currently unable to generate a response. Please try again later."
            
        except Exception as e:
            error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
            logger.error(f"[{datetime.now()}] {error_msg}")
            return "I apologize, but I'm currently unable to generate a response. Please try again later."
    
    def _generate_confidence_score(self, response_text: str) -> float:
        """
        Generate a mock confidence score for the response.
        
        This is a placeholder implementation that generates realistic-looking
        confidence scores based on response characteristics.
        
        Args:
            response_text: Generated response text
        
        Returns:
            Float between 0.0 and 1.0 representing mock confidence
        """
        # Base confidence on response length and characteristics
        base_confidence = 0.75
        
        # Longer responses get slightly higher confidence
        if len(response_text) > 200:
            base_confidence += 0.05
        
        # Responses with specific keywords get higher confidence
        confidence_keywords = ["specifically", "according to", "research shows", "studies indicate"]
        for keyword in confidence_keywords:
            if keyword.lower() in response_text.lower():
                base_confidence += 0.02
        
        # Add small random variation
        variation = random.uniform(-0.05, 0.05)
        confidence = base_confidence + variation
        
        # Clamp to valid range
        confidence = max(0.65, min(0.95, confidence))
        
        return round(confidence, 2)
        def generate(self, prompt: str, context: str = None, model: str = "llama2") -> str:
            """
            Generate basic AI response.

            This method provides a simple interface for generating AI responses
            using the specified prompt and optional context. It returns just the
            response text as a string (not a dictionary like generate_response).

            Args:
                prompt: The question or prompt to send to the LLM
                context: Optional context to include in the prompt
                model: Model name to use (default: llama2)

            Returns:
                String containing the AI-generated response

            Requirements: 2.6, 2.7
            """
            try:
                # Format the prompt using the student chat template
                if context:
                    formatted_prompt = f"""You are a helpful AI tutor. Answer the student's question clearly and concisely.
    {context}
    Question: {prompt}
    Answer:"""
                else:
                    formatted_prompt = f"""You are a helpful AI tutor. Answer the student's question clearly and concisely.
    Question: {prompt}
    Answer:"""

                # Prepare the request payload
                payload = {
                    "model": model,
                    "prompt": formatted_prompt,
                    "stream": False
                }

                # Make HTTP request to Ollama
                response = requests.post(
                    self.api_endpoint,
                    json=payload,
                    timeout=60
                )

                # Check if request was successful
                if response.status_code == 200:
                    response_data = response.json()
                    generated_text = response_data.get("response", "")
                    return generated_text
                else:
                    error_msg = f"Ollama returned status code {response.status_code}"
                    logger.error(f"[{datetime.now()}] {error_msg}")
                    return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.ConnectionError as e:
                error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.Timeout as e:
                error_msg = "Request to Ollama timed out. Please try again."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except Exception as e:
                error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

        def generate_with_rag(self, question: str, retrieved_chunks: List[str]) -> str:
            """
            Generate RAG-powered response using retrieved document chunks.

            This method formats the retrieved chunks into a context and generates
            an AI response that references the provided documents. Returns just the
            response text as a string.

            Args:
                question: The student's question
                retrieved_chunks: List of text chunks retrieved from the vector database

            Returns:
                String containing the RAG-powered AI response

            Requirements: 2.8
            """
            try:
                # Format the chunks into the Lumina RAG template
                context_parts = []
                for i, chunk in enumerate(retrieved_chunks[:3], 1):  # Use top 3 chunks
                    context_parts.append(f"{{chunk_{i}}}\n{chunk}")

                context_text = "\n\n".join(context_parts)

                formatted_prompt = f"""You are an AI assistant helping students understand their study materials.
    Use the following context from the student's documents to answer the question.

    Context:
    {context_text}

    Question: {question}
    Answer:"""

                # Prepare the request payload
                payload = {
                    "model": self.model,
                    "prompt": formatted_prompt,
                    "stream": False
                }

                # Make HTTP request to Ollama
                response = requests.post(
                    self.api_endpoint,
                    json=payload,
                    timeout=60
                )

                # Check if request was successful
                if response.status_code == 200:
                    response_data = response.json()
                    generated_text = response_data.get("response", "")
                    return generated_text
                else:
                    error_msg = f"Ollama returned status code {response.status_code}"
                    logger.error(f"[{datetime.now()}] {error_msg}")
                    return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.ConnectionError as e:
                error_msg = "Unable to connect to Ollama. Please ensure Ollama is running."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except requests.exceptions.Timeout as e:
                error_msg = "Request to Ollama timed out. Please try again."
                logger.error(f"[{datetime.now()}] {error_msg}: {str(e)}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

            except Exception as e:
                error_msg = f"Unexpected error communicating with Ollama: {str(e)}"
                logger.error(f"[{datetime.now()}] {error_msg}")
                return "I apologize, but I'm currently unable to generate a response. Please try again later."

    
    def _error_response(self, error_message: str) -> Dict[str, any]:
        """
        Create standardized error response.
        
        Args:
            error_message: Description of the error
        
        Returns:
            Error response dictionary
        """
        return {
            "response": "I apologize, but I'm currently unable to generate a response. Please try again later.",
            "confidence_score": 0.0,
            "model": self.model,
            "success": False,
            "error": error_message
        }


# Singleton instance for application-wide use
_ollama_service_instance = None


def get_ollama_service(base_url: str = "http://localhost:11434", model: str = "llama3") -> OllamaService:
    """
    Get or create the Ollama service singleton instance.
    
    Args:
        base_url: Ollama API endpoint
        model: Model name to use
    
    Returns:
        OllamaService instance
    """
    global _ollama_service_instance
    
    if _ollama_service_instance is None:
        _ollama_service_instance = OllamaService(base_url=base_url, model=model)
    
    return _ollama_service_instance
