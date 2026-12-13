
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./Achievements.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function Achievements() {
  const { token } = useAuth();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAchievements = async () => {
      try {
        const response = await fetch(
          `${API}/api/enrollments/my-courses`,
          {
            headers: { Authorization: `Bearer ${token}` },
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load achievements");
        }

        const enrolledCourses = data.data || [];

        const coursesWithProgress = await Promise.all(
          enrolledCourses.map(async (item) => {
            const courseId = item.course?._id;

            if (!courseId) return { ...item, progress: null };

            try {
              const progressResponse = await fetch(
                `${API}/api/progress/${courseId}`,
                {
                  headers: { Authorization: `Bearer ${token}` },
                  cache: "no-store",
                }
              );

              const progressData = await progressResponse.json();

              if (!progressResponse.ok) {
                throw new Error("Unable to load progress");
              }

              return { ...item, progress: progressData.data };
            } catch (err) {
              console.error(err.message);
              return { ...item, progress: null };
            }
          })
        );

        setCourses(coursesWithProgress);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) fetchAchievements();
  }, [token]);

  const completedCourses = courses.filter(
    (item) =>
      item.progress?.totalLessons > 0 &&
      item.progress?.percentage === 100
  );

  const downloadCertificate = async (courseId) => {
    try {
      const response = await fetch(
        `${API}/api/certificates/${courseId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Certificate download failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.download = "LearnSphere-Certificate.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="achievements-page">
      <div className="achievements-heading">
        <h2>My Achievements</h2>
        <p>Celebrate your completed courses and download your certificates.</p>
      </div>

      {loading ? (
        <p>Loading achievements...</p>
      ) : error ? (
        <p className="achievements-error">{error}</p>
      ) : completedCourses.length === 0 ? (
        <div className="achievements-empty">
          <h3>No certificates earned yet</h3>
          <p>Complete a course to unlock your certificate here.</p>
        </div>
      ) : (
        <>
          <div className="achievements-count">
            <h3>{completedCourses.length}</h3>
            <p>Courses Completed</p>
          </div>

          <div className="achievements-grid">
            {completedCourses.map((item) => (
              <div className="achievement-card" key={item._id}>
                <div className="achievement-icon">🏆</div>

                <h3>{item.course?.title || "Completed Course"}</h3>

                <p>Course successfully completed</p>

                <button
                  onClick={() => downloadCertificate(item.course?._id)}
                >
                  Download Certificate
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default Achievements;
