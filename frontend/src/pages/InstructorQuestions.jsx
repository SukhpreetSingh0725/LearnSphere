import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import Swal from "sweetalert2";
import "./InstructorQuestions.css";

function InstructorQuestions() {
  const { token } = useAuth();

  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);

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
        await Swal.fire("Loading Failed", err.message, "error");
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

        const response = await fetch(
          `${API}/api/questions/courses/${selectedCourse}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          },
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load questions");
        }

        setQuestions(data.questions || []);
      } catch (err) {
        await Swal.fire("Loading Failed", err.message, "error");
      } finally {
        setLoading(false);
      }
    };

    fetchQuestions();
  }, [selectedCourse, token, API]);

  const handleAnswer = async (questionId) => {
    const answer = answers[questionId]?.trim();

    if (!answer) {
      await Swal.fire("Answer Required", "Please enter an answer.", "warning");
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
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit answer");
      }

      setQuestions((prev) =>
        prev.map((item) => (item._id === questionId ? data.question : item)),
      );

      setAnswers((prev) => ({
        ...prev,
        [questionId]: "",
      }));
    } catch (err) {
      await Swal.fire("Submission Failed", err.message, "error");
    }
  };

  return (
    <div className="instructor-questions">
      <div className="questions-header">
        <h2>Student Questions & Answers</h2>
        <p>View student questions and provide helpful answers.</p>
      </div>

      <div className="questions-filter-card">
        <label>Select Course</label>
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
      </div>

      <div className="questions-list">
        {loading ? (
          <p className="questions-status">Loading questions...</p>
        ) : !selectedCourse ? (
          <p className="questions-status">
            Select a course to view its questions.
          </p>
        ) : questions.length === 0 ? (
          <p className="questions-status">
            No student questions for this course yet.
          </p>
        ) : (
          questions.map((item) => (
            <div className="question-card" key={item._id}>
              <div className="question-card-header">
                <span className="question-label">Student Question</span>
                <span
                  className={
                    item.answer ? "question-answered" : "question-pending"
                  }
                >
                  {item.answer ? "Answered" : "Pending"}
                </span>
              </div>

              <h3>{item.question}</h3>

              <div className="question-meta">
                <span>
                  <strong>Student:</strong> {item.student?.name || "Student"}
                </span>
                <span>
                  <strong>Lesson:</strong> {item.lesson?.title || "Lesson"}
                </span>
              </div>

              <div className="answer-section">
                <label>Your Answer</label>
                <textarea
                  value={answers[item._id] ?? item.answer ?? ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [item._id]: e.target.value,
                    }))
                  }
                  placeholder="Write your answer..."
                  rows={4}
                  maxLength={2000}
                />

                <div className="answer-actions">
                  <span className="answer-hint">Maximum 2000 characters</span>
                  <button type="button" onClick={() => handleAnswer(item._id)}>
                    {item.answer ? "Update Answer" : "Submit Answer"}
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default InstructorQuestions;
