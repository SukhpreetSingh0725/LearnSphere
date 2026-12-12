
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

function InstructorQuestions() {
  const { token } = useAuth();

  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

  // Fetch instructor courses
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const response = await fetch(`${API}/api/courses/my-courses`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to load courses");
        }

        setCourses(data.data || []);
      } catch (err) {
        setError(err.message);
      }
    };

    if (token) fetchCourses();
  }, [token, API]);

  // Fetch questions for selected course
  useEffect(() => {
    const fetchQuestions = async () => {
      if (!selectedCourse) {
        setQuestions([]);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API}/api/questions/courses/${selectedCourse}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load questions");
        }

        setQuestions(data.questions || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [selectedCourse, token, API]);

const handleAnswer = async (questionId) => {
    const answer = answers[questionId]?.trim();
  
    if (!answer) {
      alert("Please enter an answer.");
      return;
    }
  
    try {
      const response = await fetch(
        `${API}/api/questions/${questionId}/answer`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ answer }),
        }
      );
  
      const data = await response.json();
  
      if (!response.ok) {
        throw new Error(data.message || "Unable to submit answer");
      }
  
      setQuestions((prev) =>
        prev.map((item) =>
          item._id === questionId
            ? data.question
            : item
        )
      );
  
      setAnswers((prev) => ({
        ...prev,
        [questionId]: "",
      }));
    } catch (err) {
      alert(err.message);
    }
  };
  

  return (
    <div className="instructor-questions">
      <h2>Student Questions & Answers</h2>
      <p>View student questions and respond to them.</p>

      <select
        value={selectedCourse}
        onChange={(e) => setSelectedCourse(e.target.value)}
      >
        <option value="">Select a course</option>

        {courses.map((course) => (
          <option key={course._id} value={course._id}>
            {course.title}
          </option>
        ))}
      </select>

      {error && <p style={{ color: "#dc2626" }}>{error}</p>}

      {loading ? (
        <p>Loading questions...</p>
      ) : !selectedCourse ? (
        <p>Select a course to view its questions.</p>
      ) : questions.length === 0 ? (
        <p>No student questions for this course yet.</p>
      ) : (
        questions.map((item) => (
          <div
            key={item._id}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: "10px",
              padding: "18px",
              marginTop: "15px",
            }}
          >
            <h3>{item.question}</h3>

            <p>
              Student: {item.student?.name || "Student"}
            </p>

            <p>
              Lesson: {item.lesson?.title || "Lesson"}
            </p>

            {item.answer && (
                <p>
                    <strong>Your answer:</strong> {item.answer}
                </p>
                )}

                <textarea
                value={answers[item._id] ?? item.answer ?? ""}
                onChange={(e) =>
                    setAnswers((prev) => ({
                    ...prev,
                    [item._id]: e.target.value,
                    }))
                }
                placeholder="Write your answer..."
                rows={3}
                maxLength={2000}
                style={{
                    width: "100%",
                    padding: "12px",
                    marginTop: "10px",
                    boxSizing: "border-box",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                }}
                />

                <button
                type="button"
                onClick={() => handleAnswer(item._id)}
                style={{ marginTop: "10px" }}
                >
                {item.answer ? "Update Answer" : "Submit Answer"}
                </button>
          </div>
        ))
      )}
    </div>
  );
}

export default InstructorQuestions;
