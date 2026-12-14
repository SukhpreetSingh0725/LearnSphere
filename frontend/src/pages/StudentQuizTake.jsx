
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./StudentQuiz.css";

function StudentQuizTake() {
  const { courseId, quizId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/quizzes/${quizId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load quiz");
        }

        setQuiz(data.data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchQuiz();
  }, [quizId, token]);

  const handleAnswerChange = (questionId, selectedAnswer) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: selectedAnswer,
    }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length !== quiz.questions.length) {
      setError("Please answer every question before submitting.");
      return;
    }

    if (!window.confirm("Are you sure you want to submit this quiz?")) {
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/quizzes/${quizId}/submit`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            answers: Object.entries(answers).map(
              ([questionId, selectedAnswer]) => ({
                questionId,
                selectedAnswer,
              })
            ),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Quiz submission failed");
      }

      navigate(`/learn/${courseId}/quiz/${quizId}`, {
        replace: true,
        state: { result: data.data },
      });
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p>Loading quiz...</p>;
  if (!quiz) return <p>{error || "Quiz not found."}</p>;

  return (
    <div className="student-quiz-page">
      <button
        onClick={() =>
          navigate(`/learn/${courseId}/quiz/${quizId}`)
        }
      >
        Back to Quiz Overview
      </button>

      <h1>{quiz.title}</h1>
      <p>{quiz.description}</p>

      <h3>Answer all questions</h3>

      {quiz.questions.map((question, index) => (
        <div key={question._id}>
          <h3>
            {index + 1}. {question.question}
          </h3>

          {question.options.map((option, optionIndex) => (
            <label key={optionIndex}>
              <input
                type="radio"
                name={question._id}
                checked={answers[question._id] === optionIndex}
                onChange={() =>
                  handleAnswerChange(question._id, optionIndex)
                }
              />
              {option}
            </label>
          ))}
        </div>
      ))}

      {error && <p>{error}</p>}

      <button onClick={handleSubmit} disabled={submitting}>
        {submitting ? "Submitting..." : "Submit Quiz"}
      </button>
    </div>
  );
}

export default StudentQuizTake;
