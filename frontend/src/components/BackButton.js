// src/components/BackButton.js
import React from "react";
import { useNavigate } from "react-router-dom";

function BackButton({ goTo }) {
  const navigate = useNavigate();

  const handleClick = () => {
    if (goTo) {
      navigate(goTo); // Navigate to specific route if provided
    } else {
      navigate(-1); // Otherwise, go back to previous page
    }
  };

  return (
    <button
      onClick={handleClick}
      className="mb-4 px-3 py-1 bg-gray-300 rounded hover:bg-gray-400"
    >
      ←
    </button>
  );
}

export default BackButton;
