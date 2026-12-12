// src/pages/student/MyPerformance.js
import React, { useEffect, useState } from "react";
import axios from "axios";
import FeatureLayout from "../../layouts/FeatureLayout";

function MyPerformance() {
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPerformance = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get("http://localhost:5000/api/performance", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setPerformance(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPerformance();
  }, []);

  return (
    <FeatureLayout showBackButton={true}>
      <h2 className="text-2xl font-bold mb-4">📊 My Performance</h2>
      {loading ? (
        <p>Loading performance data...</p>
      ) : performance.length === 0 ? (
        <p>No performance records found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {performance.map((record, index) => (
            <div key={index} className="p-4 bg-white rounded shadow">
              <h3 className="font-semibold">{record.courseTitle}</h3>
              <p className="text-gray-600">Grade: {record.grade}</p>
            </div>
          ))}
        </div>
      )}
    </FeatureLayout>
  );
}

export default MyPerformance;
