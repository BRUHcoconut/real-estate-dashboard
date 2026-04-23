import React, { useState } from 'react';
export default function Login({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({ username: '', password: '', fullname: '' });
  const [error, setError] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = isLogin
      ? 'http://localhost:8080/api/auth/login'
      : 'http://localhost:8080/api/auth/register';
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          localStorage.setItem('userId', data.person_id);
          localStorage.setItem('role', data.account_role);
          onLoginSuccess();
        } else {
          alert("🎉 Đăng ký thành công! Mời bạn đăng nhập.");
          setIsLogin(true);
          setFormData({ username: '', password: '', fullname: '' });
        }
      } else {
        setError(data.error || 'Lỗi từ Server');
      }
    } catch (err) {
      setError('Lỗi kết nối đến máy chủ.');
    }
  };
  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#1a1a1a', fontFamily: 'sans-serif' }}>
      <form onSubmit={handleSubmit} style={{ background: '#fff', padding: '40px', borderRadius: '12px', width: '320px', boxShadow: '0 10px 25px rgba(0,0,0,0.5)' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '5px', color: '#333' }}>
          {isLogin ? "Đăng Nhập" : "Đăng Ký Tài Khoản"}
        </h2>
        <p style={{ textAlign: 'center', color: '#007bff', marginBottom: '20px', cursor: 'pointer', fontSize: '14px' }} onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? "Chưa có tài khoản? Đăng ký ngay." : "Đã có tài khoản? Đăng nhập."}
        </p>
        {error && <p style={{ color: 'red', textAlign: 'center', fontSize: '13px' }}>{error}</p>}
        {!isLogin && (
          <input type="text" placeholder="Họ tên" required value={formData.fullname} onChange={e => setFormData({...formData, fullname: e.target.value})} style={inputStyle}/>
        )}
        <input type="text" placeholder="Tài khoản" required value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} style={inputStyle}/>
        <input type="password" placeholder="Mật khẩu" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} style={inputStyle}/>
        <button type="submit" style={{ ...btnStyle, background: isLogin ? '#007bff' : '#28a745' }}>
          {isLogin ? "Đăng Nhập" : "Tạo Tài Khoản"}
        </button>
      </form>
    </div>
  );
}
const inputStyle = { width: '100%', padding: '12px', marginBottom: '15px', boxSizing: 'border-box', border: '1px solid #ccc', borderRadius: '5px' };
const btnStyle = { width: '100%', padding: '12px', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '16px', fontWeight: 'bold' };