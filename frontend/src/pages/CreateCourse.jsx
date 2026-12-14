import { useAuth } from "../context/AuthContext";
import { useState } from "react";
import "./CreateCourse.css";
import Swal from "sweetalert2";

function CreateCourse() {
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    description: "",
    level: "Beginner",
    price: "",
    thumbnail: "",
  });
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !formData.title.trim() ||
      !formData.category.trim() ||
      !formData.description.trim()
    ) {
      Swal.fire(
        "Required Fields",
        "Please fill in all required fields.",
        "warning",
      );
      return;
    }

    if (
      formData.price === "" ||
      !Number.isFinite(Number(formData.price)) ||
      Number(formData.price) < 0
    ) {
      Swal.fire(
        "Invalid Price",
        "Please enter a valid course price.",
        "warning",
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/courses`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          title: formData.title.trim(),
          category: formData.category.trim(),
          description: formData.description.trim(),
          price: Number(formData.price),
        }),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setFormData({
          title: "",
          category: "",
          description: "",
          level: "Beginner",
          price: "",
          thumbnail: "",
        });

        Swal.fire(
          "Course Created!",
          "Your course has been created successfully. You can now add its curriculum.",
          "success",
        );
      } else {
        Swal.fire(
          "Error",
          result.message || "Failed to create course.",
          "error",
        );
      }
    } catch (error) {
      console.error("Create course error:", error);
      Swal.fire("Error", "Unable to connect to the server.", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-course-page">
      <div className="create-course-header">
        <h2>Create New Course</h2>
        <p>Share your knowledge with students on LearnSphere.</p>
      </div>

      <form className="create-course-form" onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Course Title</label>
          <input
            type="text"
            name="title"
            placeholder="Enter course title"
            value={formData.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Category</label>
          <input
            type="text"
            name="category"
            placeholder="e.g. Web Development"
            value={formData.category}
            onChange={handleChange}
            required
          />
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea
            name="description"
            placeholder="Describe what students will learn..."
            value={formData.description}
            onChange={handleChange}
            rows="5"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Difficulty Level</label>
            <select name="level" value={formData.level} onChange={handleChange}>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="form-group">
            <label>Price (₹)</label>
            <input
              type="number"
              name="price"
              placeholder="Enter price"
              min="0"
              value={formData.price}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label>Thumbnail URL (Optional)</label>
          <input
            type="url"
            name="thumbnail"
            placeholder="https://example.com/image.jpg"
            value={formData.thumbnail}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          className="submit-course-form-btn"
          disabled={loading}
        >
          {loading ? "Creating Course..." : "Create Course"}
        </button>
      </form>
    </div>
  );
}

export default CreateCourse;
