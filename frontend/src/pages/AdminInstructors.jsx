import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminInstructors.css";

function AdminInstructors() {
  const { token } = useAuth();

  const [instructors, setInstructors] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchInstructors = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/admin/users/instructors",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to fetch instructors");
        }

        setInstructors(data.data);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchInstructors();
    }
  }, [token]);

  const filteredInstructors = instructors.filter((instructor) =>
    `${instructor.name} ${instructor.email}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) return <p>Loading instructors...</p>;

  return (
    <div className="admin-instructors">
      <div className="admin-instructors-header">
        <div>
          <h2>All Instructors</h2>
          <p>View instructor profiles and teaching performance.</p>
        </div>

        <span>Total Instructors: {instructors.length}</span>
      </div>

      {error && <p className="admin-error">{error}</p>}

      <input
        type="text"
        placeholder="Search instructor by name or email..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="admin-instructor-search"
      />

      {!error && filteredInstructors.length === 0 ? (
        <p>No instructors found.</p>
      ) : (
        <div className="admin-instructors-table-wrapper">
          <table className="admin-instructors-table">
            <thead>
              <tr>
                <th>Instructor</th>
                <th>Email</th>
                <th>Total Courses</th>
                <th>Published</th>
                <th>Total Students</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>

            <tbody>
              {filteredInstructors.map((instructor) => (
                <tr key={instructor._id}>
                  <td>
                    <div className="admin-instructor-info">
                      {instructor.profileImage ? (
                        <img
                          src={instructor.profileImage}
                          alt={instructor.name}
                        />
                      ) : (
                        <div className="admin-instructor-avatar">
                          {instructor.name.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <span>{instructor.name}</span>
                    </div>
                  </td>

                  <td>{instructor.email}</td>
                  <td>{instructor.totalCourses}</td>
                  <td>{instructor.publishedCourses}</td>
                  <td>{instructor.totalStudents}</td>

                  <td>
                    <span
                      className={
                        instructor.isActive
                          ? "user-status active"
                          : "user-status inactive"
                      }
                    >
                      {instructor.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td>
                    {new Date(instructor.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminInstructors;
