const fs = require('fs');

let content = fs.readFileSync('frontend/src/pages/Dashboard.jsx', 'utf8');
let lines = content.split(/\r?\n/);

const replacement = `        {/* COMBINED PERSONAL TAB */}
        {activeTab === 'personal' && (
          <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '30px', alignItems: 'start' }}>
            
            {/* Left Column: Profile form */}
            <div>
              <h1 style={titleStyle}>Hồ sơ Cá Nhân</h1>
              <form onSubmit={handleProfileSave} style={{ ...glassCard, padding: '30px' }}>
                 <div style={{marginBottom: '20px'}}>
                    <label style={labelStyle}>Tên Đăng Nhập</label>
                    <input type="text" value={profileData.username} disabled style={{...inputStyle, background: 'rgba(51, 65, 85, 0.3)', color: '#64748b'}} />
                 </div>
                 <div style={{marginBottom: '20px'}}>
                    <label style={labelStyle}>Họ và Tên</label>
                    <input type="text" value={profileData.name} onChange={e => setProfileData({...profileData, name: e.target.value})} style={{...inputStyle, width: '100%'}} required />
                 </div>
                 <div style={{marginBottom: '20px'}}>
                    <label style={labelStyle}>Địa chỉ Email</label>
                    <input type="email" value={profileData.email} onChange={e => setProfileData({...profileData, email: e.target.value})} style={{...inputStyle, width: '100%'}} />
                 </div>
                 <div style={{marginBottom: '30px'}}>
                    <label style={labelStyle}>Số Điện Thoại</label>
                    <input type="tel" value={profileData.phone} onChange={e => setProfileData({...profileData, phone: e.target.value})} style={{...inputStyle, width: '100%'}} />
                 </div>
                 <button type="submit" disabled={isSavingProfile} style={{ ...primaryBtn, width: '100%' }}>{isSavingProfile ? 'Đang cập nhật...' : '✅ Lưu Cập Nhật'}</button>
              </form>
            </div>

            {/* Right Column: Properties & History */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
              
              {/* My Properties */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ ...titleStyle, margin: 0, fontSize: '1.5rem' }}>Tài sản của tôi</h2>
                  <button type="button" onClick={() => setShowPostProperty(true)} style={{ ...primaryBtn, width: 'auto', padding: '10px 20px', background: 'linear-gradient(135deg, #10b981, #059669)', fontSize: '0.9rem' }}>+ Đăng bán BĐS mới</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                  {ownedProperties.length > 0 ? ownedProperties.map(p => (
                    <div key={p.property_id} style={{ ...glassCard, padding: '20px' }} className="agent-card">
                      <span style={{...badgeStyle, float: 'right', background: p.status === 'available' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.2)', color: p.status === 'available' ? '#4ade80' : '#facc15'}}>{p.status}</span>
                      <h3 onClick={() => openPropertyDetail(p)} style={{ margin: '0 0 10px', color: '#f8fafc', fontSize: '1.1rem', cursor: 'pointer' }}>{p.street_address}</h3>
                      <p style={{ margin: '0 0 15px', color: '#94a3b8', fontSize: '0.85rem' }}>{p.ward_district}, {p.city_province}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '15px' }}>
                        <div>
                          <span style={{ fontSize: '0.8rem', color: '#64748b', textTransform: 'uppercase', display: 'block' }}>{p.type}</span>
                          <strong style={{ color: '#38bdf8', fontSize: '1.1rem' }}>{Number(p.price).toLocaleString()}đ</strong>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setEditPropertyData(p); }} style={{ ...primaryBtn, flex: 1, padding: '6px', fontSize: '0.85rem' }}>Cập nhật ✎</button>
                        <button type="button" onClick={(e) => { e.stopPropagation(); handleDeleteProperty(p.property_id); }} style={{ ...secondaryBtn, flex: 1, padding: '6px', fontSize: '0.85rem', color: '#f43f5e', border: '1px solid currentColor' }}>Gỡ Bài 🗑</button>
                      </div>
                    </div>
                  )) : <p style={{ color: '#64748b' }}>Bạn chưa rao bán BĐS nào.</p>}
                </div>
              </div>

              {/* Viewings History */}
              <div>
                <h2 style={{ ...titleStyle, margin: '0 0 20px 0', fontSize: '1.5rem' }}>Lịch sử xem nhà (Lịch cá nhân)</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {viewings.length > 0 ? viewings.map(v => (
                    <div key={v.viewing_id} style={{ ...glassCard, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px' }}>
                      <div>
                        <h3 style={{ margin: '0 0 5px 0', color: '#f8fafc', fontSize: '1.05rem' }}>{v.type} - {v.street_address}</h3>
                        <p style={{ margin: '0 0 8px 0', color: '#94a3b8', fontSize: '0.85rem' }}>{new Date(v.view_date).toLocaleDateString('vi-VN', {timeZone: 'UTC'})} • Agent: {v.agent_name}</p>
                        <span style={{ ...badgeStyle, fontSize: '0.75rem', background: v.status === 'completed' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.2)', color: v.status === 'completed' ? '#4ade80' : '#facc15' }}>{v.status}</span>
                      </div>
                      <button type="button" onClick={() => { setFeedbackData({ viewing_id: v.viewing_id, status: v.status, feedback: v.feedback || '' }); setShowFeedback(true); }} style={{ ...primaryBtn, width: 'auto', padding: '8px 15px', background: 'transparent', border: '1px solid #38bdf8', color: '#38bdf8', fontSize: '0.85rem' }}>Đánh giá</button>
                    </div>
                  )) : <p style={{ color: '#64748b' }}>Bạn chưa có lịch trình nào.</p>}
                </div>
              </div>

            </div>
          </div>
        )}`;

// Splice lines explicitly. Profile starts at 581 index 580. My properties ends at 653 index 652. Wait, closing div is 654.
lines = [...lines.slice(0, 580), replacement, ...lines.slice(655)];

fs.writeFileSync('frontend/src/pages/Dashboard.jsx', lines.join('\n'), 'utf8');
console.log('Successfully updated Dashboard.jsx');
