'use client';

import { useState } from "react";
import Swal from "sweetalert2";
import axios from "axios";
import config from "../config";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";

export default function SignInPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false); // 👁 เพิ่ม state สำหรับ toggle
  const router = useRouter();


  const signin = async () => {
    try {
      const payload = { username, password };
      const res = await axios.post(`${config.apiServer}/api/user/signIn`, payload);

      if (res.data.token !== undefined) {
        const { token, id, name, level, shopId, shopName } = res.data;

        // ✅ เก็บข้อมูล
        localStorage.setItem(config.token, token);
        localStorage.setItem("next_name", name);
        localStorage.setItem("next_user_id", String(id));
        localStorage.setItem("next_level", level);
        localStorage.setItem("shopId", String(shopId));
        localStorage.setItem("shopName", shopName ?? '');

        // ✅ SweetAlert แสดงทั้งชื่อผู้ใช้ + ร้าน
        await Swal.fire({
          title: "เข้าสู่ระบบสำเร็จ!",
          html: `
            <div style="line-height:1.6;text-align:left">
              <div>ยินดีต้อนรับ <b>${name}</b></div>
              <div>ร้าน: <b>[${shopId}] ${shopName ?? '-'}</b></div>
            </div>
          `,
          icon: "success",
          showConfirmButton: false,
          timer: 2000,
        });

        // ✅ นำทางตามสิทธิ์
        // นำทางตามสิทธิ์
        if (level === "superadmin" || level === "admin") {
          router.push("/backoffice/dashboard");
        } else if (level === "user") {
          router.push("/backoffice/sale");
        } else {
          Swal.fire({
            title: "สิทธิ์ไม่ถูกต้อง",
            text: "ไม่พบสิทธิ์ผู้ใช้งานที่ถูกต้อง",
            icon: "warning",
          });
        }
      }
    } catch (err) {
      const error = err as AxiosError<{ error?: string }>;
      Swal.fire({
        title: "เข้าสู่ระบบไม่สำเร็จ",
        text: error.response?.data?.error || error.message,
        icon: "error",
      });
    }
  };

  // ✅ เพิ่มฟังก์ชัน handleKeyDown สำหรับ Enter
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      signin();
    }
  };

  return (
    <div
      className="d-flex align-items-center justify-content-center"
      style={{
        height: "100vh", // 🔹 เต็มหน้าจอแนวตั้ง
        width: "100vw",  // 🔹 เต็มหน้าจอแนวนอน
        background: "linear-gradient(180deg, #001f4d 0%, #003c8f 50%, #0066cc 100%)", // 🔹 เฉดฟ้าเต็มจอ
      }}
    >
      <div
        className="card shadow-lg border-0 p-4"
        style={{
          width: "400px",
          borderRadius: "15px",
          backgroundColor: "rgba(255, 255, 255, 0.95)",
        }}
      >
        <h4 className="fw-bold text-dark text-center">ระบบ POS สำหรับอาหาร</h4>
        <div className="text-center mb-4">
          <div
            style={{
              fontSize: "80px",
              color: "#004e92",
            }}
          >
            <i className="fas fa-user-circle"></i>
          </div>
          <h4 className="fw-bold text-dark">เข้าสู่ระบบสมาชิก</h4>
        </div>

        <div>
          <div className="input-group mb-3">
            <span className="input-group-text bg-white border-end-0">
              <i className="fas fa-user text-secondary"></i>
            </span>
            <input
              type="text"
              className="form-control border-start-0"
              placeholder="ชื่อผู้ใช้"
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={handleKeyDown} // ✅ รองรับกด Enter ที่ช่อง username
            />
          </div>

          <div className="input-group mb-3">
            <span className="input-group-text bg-white border-end-0">
              <i className="fas fa-lock text-secondary"></i>
            </span>
            {/* 👁 ช่องกรอกรหัสผ่าน */}
            <input
              type={showPassword ? "text" : "password"}  // ✅ สลับการแสดงผล
              className="form-control border-start-0 border-end-0"
              placeholder="รหัสผ่าน"
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={handleKeyDown}
            />

            {/* 👁 ไอคอน toggle ด้านขวา */}
            <span
              className="input-group-text bg-white border-start-0"
              style={{ cursor: "pointer" }}
              onClick={() => setShowPassword(!showPassword)}
            >
              <i className={`fas ${showPassword ? "fa-eye-slash" : "fa-eye"} text-secondary`}></i>
            </span>
          </div>

          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="form-check">

              <label className="form-check-label small text-secondary" htmlFor="rememberMe">

              </label>
            </div>
            <a href="#" className="small text-primary text-decoration-none">

            </a>
          </div>

          <button
            className="btn w-100 text-white fw-bold py-2"
            style={{
              backgroundColor: "#ff4500",
              borderRadius: "8px",
              letterSpacing: "0.5px",
            }}
            onClick={signin}
          >
            เข้าสู่ระบบ
          </button>
        </div>
      </div>
    </div>
  );
}

