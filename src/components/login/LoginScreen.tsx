"use client";

import LoginForm from "./LoginForm";
import LoginTopImage from "./LoginTopImage";

export default function LoginScreen() {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-white">
      {/* Wave decorations */}
      <svg
        className="absolute -top-24 -left-24 w-[600px] opacity-10 pointer-events-none"
        viewBox="0 0 1440 320"
      >
        <path
          fill="#000"
          d="M0,96L48,112C96,128,192,160,288,176C384,192,480,192,576,170.7C672,149,768,107,864,96C960,85,1056,107,1152,128C1248,149,1344,171,1392,181.3L1440,192L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
        />
      </svg>
      <svg
        className="absolute -bottom-24 -right-24 w-[600px] opacity-10 pointer-events-none rotate-180"
        viewBox="0 0 1440 320"
      >
        <path
          fill="#000"
          d="M0,96L48,112C96,128,192,160,288,176C384,192,480,192,576,170.7C672,149,768,107,864,96C960,85,1056,107,1152,128C1248,149,1344,171,1392,181.3L1440,192L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
        />
      </svg>

      {/* Content */}
      <div className="relative z-10 flex flex-col lg:flex-row items-center justify-center min-h-screen px-4">
        {/* Left / Top — illustration */}
        <div className="flex-1 flex items-center justify-center py-8 lg:py-0">
          <LoginTopImage />
        </div>

        {/* Right / Bottom — form */}
        <div className="flex-1 flex items-center justify-center">
          <div className="w-full max-w-md">
            <LoginForm />
          </div>
        </div>
      </div>
    </div>
  );
}
