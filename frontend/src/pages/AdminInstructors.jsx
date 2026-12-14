import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import "./AdminInstructors.css";

function AdminInstructors() {
  const { token } = useAuth();

  const [instructors, setInstructors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchInstructors = async () => {
    try {
      setLoading(true);
      setError("");
  
      const response = await fetch(
       `${import.meta.env.VITE_API_URL}/api/admin/users/instructors`,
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
  
  useEffect(() => {
    if (token) {
      fetchInstructors();
    }
  }, [token]);

  const filteredInstructors = instructors.filter((instructor) => {
    const matchesSearch = `${instructor.name} ${instructor.email}`
      .toLowerCase()
      .includes(search.toLowerCase());
  
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && instructor.isActive) ||
      (statusFilter === "inactive" && !instructor.isActive);
  
    return matchesSearch && matchesStatus;
  });

  if (loading) return <p>Loading instructors...</p>;

  return (
    <div className="admin-instructors">
     <div className="admin-instructors-header">
      <div>
        <h2>All Instructors</h2>
        <p>View instructor profiles and teaching performance.</p>
      </div>

      <div className="admin-instructors-header-actions">
        <span>Total Instructors: {instructors.length}</span>
        <button onClick={fetchInstructors} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>
    </div>

      {error && <p className="admin-error">{error}</p>}

      <div className="admin-instructor-filters">
        <input
          type="text"
          placeholder="Search instructor by name or email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="admin-instructor-search"
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {!error && filteredInstructors.length === 0 ? (
        <div className="admin-instructors-empty">
        <h3>No Instructors Found</h3>
        <p>
          {search || statusFilter !== "all"
            ? "Try changing your search or status filter."
            : "No instructors have registered yet."}
        </p>
      </div>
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
