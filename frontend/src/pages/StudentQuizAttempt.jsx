
import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./StudentQuiz.css";

function StudentQuizAttempt() {
  const { courseId, quizId } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [quiz, setQuiz] = useState(null);
  const [result, setResult] = useState(location.state?.result || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        setLoading(true);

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

  useEffect(() => {
    setResult(location.state?.result || null);
  }, [location.key, location.state]);

  if (loading) return <p>Loading quiz...</p>;
  if (!quiz) return <p>{error || "Quiz not found."}</p>;

  return (
    <div className="student-quiz-page">
      <button onClick={() => navigate(`/learn/${courseId}`)}>
        Back to Course
      </button>

      <h1>{quiz.title}</h1>
      <p>{quiz.description}</p>

      <p>Passing Score: {quiz.passingScore}%</p>
      <p>Total Attempts: {quiz.totalAttempts}</p>
      <p>Attempts Remaining: {quiz.remainingAttempts}</p>

      {quiz.attemptHistory?.length > 0 && (
        <div>
          <h3>Previous Attempts</h3>

          {quiz.attemptHistory.map((attempt) => (
            <div key={attempt._id}>
              <p>
                Attempt {attempt.attemptNumber} (Cycle {attempt.cycleNumber})
              </p>
              <p>Score: {attempt.score}%</p>
              <p>Status: {attempt.passed ? "Passed" : "Failed"}</p>
              <p>
                Submitted: {new Date(attempt.submittedAt).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {quiz.alreadyPassed && (
        <div>
          <h3>You have already passed this quiz!</h3>
          <p>Your Best Score: {quiz.bestScore}%</p>
          <p>You can reattempt the quiz. Your best score will be kept.</p>
        </div>
      )}

      {quiz.cooldownUntil && quiz.remainingAttempts === 0 && (
        <div>
          <h3>Maximum Attempts Reached</h3>
          <p>You can attempt this quiz again after:</p>
          <strong>
            {new Date(quiz.cooldownUntil).toLocaleString()}
          </strong>
        </div>
      )}

      {result && (
        <div>
          <h2>Quiz Result</h2>

          <h3>
            Score: {result.score}% ({result.correctCount}/{result.totalQuestions})
          </h3>

          <h3>
            {result.passed
              ? "Congratulations! You Passed."
              : "You Did Not Pass."}
          </h3>

          <p>Your Best Score: {quiz.bestScore}%</p>

          {result.results.map((item, index) => (
            <div key={item.questionId}>
              <h4>
                {index + 1}. {item.question}
              </h4>

              <p>Your Answer: {item.selectedAnswerText}</p>

              {item.isCorrect ? (
                <p style={{ color: "green" }}>Correct!</p>
              ) : (
                <>
                  <p style={{ color: "red" }}>Incorrect.</p>
                  <p>Correct Answer: {item.correctAnswer}</p>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {error && <p>{error}</p>}

      {quiz.remainingAttempts > 0 ? (
        <button
          onClick={() =>
            navigate(`/learn/${courseId}/quiz/${quizId}/attempt`)
          }
        >
          {result || quiz.alreadyPassed ? "Reattempt Quiz" : "Start Quiz"}
        </button>
      ) : (
        <p>You cannot attempt this quiz right now.</p>
      )}

      <button onClick={() => navigate(`/learn/${courseId}`)}>
        Return to Course
      </button>
    </div>
  );
}

export default StudentQuizAttempt;
