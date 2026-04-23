import React, { useState, useEffect } from 'react';

export default function Dashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('properties');
  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);
  const [viewings, setViewings] = useState([]);

  const [propSearch, setPropSearch] = useState('');
  const [propTypeFilter, setPropTypeFilter] = useState('');
  const [propSort, setPropSort] = useState('');
  const [propPriceMax, setPropPriceMax] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  const [agentSearch, setAgentSearch] = useState('');
  const [agentSort, setAgentSort] = useState('');

  const [historySearchId, setHistorySearchId] = useState('');
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [ownedPropSort, setOwnedPropSort] = useState('');
  const [viewingSort, setViewingSort] = useState('');

  const [custSearchBy, setCustSearchBy] = useState('phone');
  const [custSearchTerm, setCustSearchTerm] = useState('');
  const [customerData, setCustomerData] = useState(null);
  const [custLoading, setCustLoading] = useState(false);

  const [propertyDetail, setPropertyDetail] = useState(null);
  const [agentDetail, setAgentDetail] = useState(null);
  const [showBooking, setShowBooking] = useState(false);
  const [bookingData, setBookingData] = useState({ property_id: '', agent_id: '', view_date: '' });
  const [showFeedback, setShowFeedback] = useState(false);

  const openPropertyDetail = async (p) => {
    setPropertyDetail(p);
    setHistoryData(null);
    setHistoryLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/properties/${p.property_id}/history`);
      if (res.ok) setHistoryData(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setHistoryLoading(false);
    }
  };
  const [feedbackData, setFeedbackData] = useState({ viewing_id: '', status: '', feedback: '' });

  const [profileData, setProfileData] = useState({ name: '', email: '', phone: '', username: '' });
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [userContracts, setUserContracts] = useState({ boughtContracts: [], soldContracts: [], agentContracts: [], payments: [] });

  const isAdmin = localStorage.getItem('role') === 'admin';
  const isAgent = localStorage.getItem('role') === 'agent';

  const [adminStats, setAdminStats] = useState({ totalProperties: 0, totalAgents: 0, totalCustomers: 0, pendingViewings: 0 });
  const [adminStatsLoading, setAdminStatsLoading] = useState(false);

  const [agentSchedule, setAgentSchedule] = useState([]);
  const [showAgentFeedback, setShowAgentFeedback] = useState(false);
  const [agentFeedbackData, setAgentFeedbackData] = useState({ viewing_id: '', status: '' });

  const [showAddAgent, setShowAddAgent] = useState(false);
  const [newAgentData, setNewAgentData] = useState({ name: '', years_of_experience: '', rating: '', phone: '', email: '' });

  const handleAddAgentSubmit = async (e) => {
    e.preventDefault();
    const currentUserId = localStorage.getItem('userId');
    try {
      const payload = { ...newAgentData, requesterId: currentUserId };
      const res = await fetch('http://localhost:8080/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Thêm Agent thành công!");
        setShowAddAgent(false);
        setNewAgentData({ name: '', years_of_experience: '', rating: '', phone: '', email: '' });
        fetchData();
      } else {
        const error = await res.json();
        alert(error.error || "Lỗi thêm Agent");
      }
    } catch (err) { console.error(err); }
  };

  const [editAgentData, setEditAgentData] = useState(null);

  const handleEditAgentSubmit = async (e) => {
    e.preventDefault();
    try {
      const currentUserId = localStorage.getItem('userId');
      const payload = {
        ...editAgentData,
        name: editAgentData.person_name,
        requesterId: currentUserId
      };
      const res = await fetch(`http://localhost:8080/api/agents/${editAgentData.agent_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Cập nhật Agent thành công!");
        setEditAgentData(null);
        setAgentDetail(null);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Lỗi cập nhật");
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteAgent = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa Agent này không?")) return;
    try {
      const currentUserId = localStorage.getItem('userId');
      const res = await fetch(`http://localhost:8080/api/agents/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requesterId: currentUserId })
      });
      if (res.ok) {
        alert("Xóa thành công!");
        setAgentDetail(null);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error || "Lỗi xóa Agent");
      }
    } catch (err) { console.error(err); }
  };

  const [ownedProperties, setOwnedProperties] = useState([]);
  const [showPostProperty, setShowPostProperty] = useState(false);
  const [newPropertyData, setNewPropertyData] = useState({
    street: '', district: '', city: '', type: 'apartment', area: '', price: '', description: '', image_url: ''
  });

  const [wishlist, setWishlist] = useState(() => {
    try { return JSON.parse(localStorage.getItem('wishlist')) || []; } catch (e) { return []; }
  });
  useEffect(() => { localStorage.setItem('wishlist', JSON.stringify(wishlist)); }, [wishlist]);

  const toggleWishlist = (propId, e) => {
    e.stopPropagation();
    setWishlist(prev => prev.includes(propId) ? prev.filter(id => id !== propId) : [...prev, propId]);
  };

  const [editPropertyData, setEditPropertyData] = useState(null);

  const handleEditPropertySubmit = async (e) => {
    e.preventDefault();
    const currentUserId = localStorage.getItem('userId');
    try {
      const payload = {
        ...editPropertyData,
        userId: currentUserId,
        street: editPropertyData.street_address,
        district: editPropertyData.ward_district,
        city: editPropertyData.city_province
      };
      const res = await fetch(`http://localhost:8080/api/properties/${editPropertyData.property_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Cập nhật BĐS thành công!");
        setEditPropertyData(null);
        fetchOwnedProperties();
        fetchData();
      } else {
        alert("Lỗi cập nhật BĐS!");
      }
    } catch (err) { console.error(err); }
  };

  const handleDeleteProperty = async (property_id) => {
    if (!window.confirm("Bạn có chắc chắn muốn gỡ bài (ẩn) BĐS này?")) return;
    const currentUserId = localStorage.getItem('userId');
    try {
      const prop = ownedProperties.find(p => p.property_id === property_id);
      const payload = { ...prop, status: 'hidden', userId: currentUserId };
      const res = await fetch(`http://localhost:8080/api/properties/${property_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Gỡ bài thành công!");
        fetchOwnedProperties();
        fetchData();
      } else {
        alert("Lỗi gỡ bài!");
      }
    } catch (err) { console.error(err); }
  };

  const fetchOwnedProperties = async () => {
    const currentUserId = localStorage.getItem('userId');
    if (!currentUserId) return;
    try {
      const res = await fetch(`http://localhost:8080/api/properties/owned?userId=${currentUserId}`);
      if (res.ok) setOwnedProperties(await res.json());
    } catch (err) { console.error(err); }
  };

  const fetchData = async () => {
    try {
      const currentUserId = localStorage.getItem('userId');
      const historyUrl = currentUserId ? `http://localhost:8080/api/viewings/history?userId=${currentUserId}` : '';
      const profileUrl = currentUserId ? `http://localhost:8080/api/users/${currentUserId}` : '';

      const requests = [
        fetch('http://localhost:8080/api/properties'),
        fetch('http://localhost:8080/api/agents')
      ];
      if (historyUrl) requests.push(fetch(historyUrl));
      if (profileUrl) requests.push(fetch(profileUrl));

      const responses = await Promise.all(requests);
      setProperties(await responses[0].json());
      setAgents(await responses[1].json());
      if (responses[2] && responses[2].ok) setViewings(await responses[2].json());
      if (responses[3] && responses[3].ok) {
        const pData = await responses[3].json();
        setProfileData({ ...profileData, ...pData });
      }
      fetchOwnedProperties();

      if (currentUserId) {
        const resContracts = await fetch(`http://localhost:8080/api/users/${currentUserId}/contracts`);
        if (resContracts.ok) {
          setUserContracts(await resContracts.json());
        }
      }
    } catch (err) { console.error(err); }
  };

  const fetchAgentSchedule = async () => {
    const currentUserId = localStorage.getItem('userId');
    if (!currentUserId) return;
    try {
      const res = await fetch(`http://localhost:8080/api/viewings/agent-schedule?agentId=${currentUserId}`);
      if (res.ok) setAgentSchedule(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchAdminStats = async () => {
    const currentUserId = localStorage.getItem('userId');
    if (!currentUserId) return;
    setAdminStatsLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/admin/stats?requesterId=${currentUserId}`);
      if (res.ok) setAdminStats(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setAdminStatsLoading(false);
    }
  };

  useEffect(() => {
    const role = localStorage.getItem('role');
    if (role === 'agent') {
      setActiveTab('agent_schedule');
    } else if (role === 'admin') {
      setActiveTab('customer');
    }
    fetchData();
    if (role === 'agent') {
      fetchAgentSchedule();
    } else if (role === 'admin') {
      fetchAdminStats();
    }
  }, []);

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    const currentUserId = localStorage.getItem('userId') || '999';
    const res = await fetch('http://localhost:8080/api/viewings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...bookingData, customer_id: currentUserId })
    });
    if (res.ok) { alert("Đặt lịch thành công!"); setShowBooking(false); fetchData(); }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`http://localhost:8080/api/viewings/${feedbackData.viewing_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: feedbackData.status, feedback: feedbackData.feedback })
    });
    if (res.ok) { alert("Cập nhật thành công!"); setShowFeedback(false); fetchData(); }
  };

  const handleAgentFeedbackSubmit = async (e) => {
    e.preventDefault();
    const res = await fetch(`http://localhost:8080/api/viewings/${agentFeedbackData.viewing_id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: agentFeedbackData.status })
    });
    if (res.ok) { alert("Cập nhật lịch cho Khách thành công!"); setShowAgentFeedback(false); fetchAgentSchedule(); }
  };

  const handleHistorySearch = async () => {
    if (!historySearchId) return;
    setHistoryLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/properties/${historySearchId}/history`);
      if (res.ok) {
        const data = await res.json();
        setHistoryData(data);
      } else {
        alert("Không tìm thấy thông tin mảnh đất.");
        setHistoryData(null);
      }
    } catch (err) {
      console.error(err);
    }
    setHistoryLoading(false);
  };

  const handleCustomerSearch = async () => {
    if (!custSearchTerm) return;
    setCustLoading(true);
    try {
      const res = await fetch(`http://localhost:8080/api/customers/search?searchBy=${custSearchBy}&searchTerm=${custSearchTerm}`);
      if (res.ok) {
        const data = await res.json();
        if (data && Object.keys(data).length > 0) {
          setCustomerData(data);
        } else {
          alert("Không tìm thấy thông tin khách hàng.");
          setCustomerData(null);
        }
      } else {
        alert("Lỗi khi tra cứu.");
      }
    } catch (err) {
      console.error(err);
    }
    setCustLoading(false);
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setIsSavingProfile(true);
    const currentUserId = localStorage.getItem('userId');
    try {
      const res = await fetch(`http://localhost:8080/api/users/${currentUserId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData)
      });
      if (res.ok) {
        alert("Cập nhật hồ sơ thành công!");
        setIsEditingProfile(false);
      }
      else alert("Lỗi cập nhật!");
    } catch (err) {
      console.error(err);
    }
    setIsSavingProfile(false);
  };

  const handlePostPropertySubmit = async (e) => {
    e.preventDefault();
    const currentUserId = localStorage.getItem('userId');
    try {
      const payload = { ...newPropertyData, owner_id: currentUserId };
      const res = await fetch('http://localhost:8080/api/properties', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        alert("Đăng bán Bất Động Sản thành công!");
        setShowPostProperty(false);
        setNewPropertyData({ street: '', district: '', city: '', type: 'apartment', area: '', price: '', description: '' });
        fetchOwnedProperties();
        fetchData();
      } else {
        alert("Lỗi đăng bán BĐS!");
      }
    } catch (err) {
      console.error(err);
    }
  };

  let filteredProperties = properties.filter(p => {

    const addr = `${p.street_address || ''} ${p.ward_district || ''} ${p.city_province || ''}`.toLowerCase();
    if (propSearch && !addr.includes(propSearch.toLowerCase())) return false;

    if (propTypeFilter && propTypeFilter !== 'all' && (p.type || '').toLowerCase() !== propTypeFilter.toLowerCase()) return false;

    if (propPriceMax && Number(p.price) > Number(propPriceMax)) return false;
    return true;
  });

  if (propSort === 'district') {
    filteredProperties.sort((a, b) => (a.ward_district || '').localeCompare(b.ward_district || ''));
  } else if (propSort === 'street') {
    filteredProperties.sort((a, b) => (a.street_address || '').localeCompare(b.street_address || ''));
  } else if (propSort === 'priceAsc') {
    filteredProperties.sort((a, b) => Number(a.price) - Number(b.price));
  } else if (propSort === 'priceDesc') {
    filteredProperties.sort((a, b) => Number(b.price) - Number(a.price));
  }

  useEffect(() => {
    setCurrentPage(1);
  }, [propSearch, propTypeFilter, propSort, propPriceMax]);

  const totalPages = Math.ceil(filteredProperties.length / itemsPerPage);
  const currentProperties = filteredProperties.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  let filteredAgents = agents.filter(a => {
    if (agentSearch && !(a.person_name || '').toLowerCase().includes(agentSearch.toLowerCase())) return false;
    return true;
  });

  if (agentSort === 'rating') {
    filteredAgents.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  } else if (agentSort === 'experience') {
    filteredAgents.sort((a, b) => Number(b.years_of_experience || 0) - Number(a.years_of_experience || 0));
  }

  let sortedOwnedProperties = [...ownedProperties];
  if (ownedPropSort === 'price-asc') sortedOwnedProperties.sort((a,b) => Number(a.price) - Number(b.price));
  else if (ownedPropSort === 'price-desc') sortedOwnedProperties.sort((a,b) => Number(b.price) - Number(a.price));
  else if (ownedPropSort === 'status') sortedOwnedProperties.sort((a,b) => (a.status || '').localeCompare(b.status || ''));

  let sortedViewings = [...viewings];
  if (viewingSort === 'date-desc') sortedViewings.sort((a,b) => new Date(b.view_date) - new Date(a.view_date));
  else if (viewingSort === 'date-asc') sortedViewings.sort((a,b) => new Date(a.view_date) - new Date(b.view_date));
  else if (viewingSort === 'status') sortedViewings.sort((a,b) => (a.status || '').localeCompare(b.status || ''));

  return (
    <div style={{ fontFamily: '"Inter", sans-serif', background: '#0f172a', minHeight: '100vh', color: '#e2e8f0' }}>
      <nav style={{ background: 'rgba(30, 41, 59, 0.8)', backdropFilter: 'blur(10px)', padding: '15px 40px', display: 'flex', gap: '20px', alignItems: 'center', borderBottom: '1px solid #334155', position: 'sticky', top: 0, zIndex: 100 }}>
        <h2 style={{ marginRight: 'auto', fontWeight: 800, background: 'linear-gradient(90deg, #38bdf8, #818cf8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', letterSpacing: '-0.5px' }}>LUMIERE<span style={{ fontWeight: 300 }}>ESTATE</span></h2>
        {!isAgent && <button onClick={() => setActiveTab('properties')} style={{ ...navBtn, color: activeTab === 'properties' ? '#38bdf8' : '#94a3b8' }}>Bất Động Sản</button>}
        {!isAgent && <button onClick={() => setActiveTab('wishlist')} style={{ ...navBtn, color: activeTab === 'wishlist' ? '#f43f5e' : '#94a3b8' }}>Yêu Thích 💖</button>}
        {!isAgent && <button onClick={() => setActiveTab('agents')} style={{ ...navBtn, color: activeTab === 'agents' ? '#38bdf8' : '#94a3b8' }}>Agents</button>}
        {isAdmin && <button onClick={() => setActiveTab('customer')} style={{ ...navBtn, color: activeTab === 'customer' ? '#38bdf8' : '#94a3b8' }}>Admin Console</button>}
        <button onClick={() => setActiveTab('search_users')} style={{ ...navBtn, color: activeTab === 'search_users' ? '#38bdf8' : '#94a3b8' }}>Tìm Người Dùng</button>
        {isAgent && <button onClick={() => setActiveTab('agent_schedule')} style={{ ...navBtn, color: activeTab === 'agent_schedule' ? '#38bdf8' : '#94a3b8' }}>Lịch làm việc</button>}

        <button onClick={() => setActiveTab('personal')} style={{ ...navBtn, color: activeTab === 'personal' ? '#38bdf8' : '#94a3b8' }}>Trang cá nhân</button>
        <button onClick={onLogout} style={{ ...navBtn, background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', borderRadius: '8px', padding: '8px 16px', marginLeft: '10px' }}>Đăng xuất</button>
      </nav>

      <div style={{ padding: '40px', maxWidth: '1400px', margin: '0 auto' }}>

        {activeTab === 'properties' && (
          <div className="fade-in">
            <h1 style={titleStyle}>Khám phá Bất Động Sản</h1>
            <div style={filterRibbon}>
              <input type="text" placeholder="Tìm theo địa chỉ..." value={propSearch} onChange={e => setPropSearch(e.target.value)} style={inputStyle} />
              <select value={propTypeFilter} onChange={e => setPropTypeFilter(e.target.value)} style={selectStyle}>
                <option value="all">Tất cả loại hình (All Types)</option>
                <option value="land">Đất nền (Land)</option>
                <option value="apartment">Căn hộ (Apartment)</option>
                <option value="villa">Biệt thự (Villa)</option>
              </select>
              <input type="number" placeholder="Mức giá tối đa (VND)" value={propPriceMax} onChange={e => setPropPriceMax(e.target.value)} style={inputStyle} />
              <select value={propSort} onChange={e => setPropSort(e.target.value)} style={selectStyle}>
                <option value="">Sắp xếp mặc định</option>
                <option value="district">Quận / Huyện</option>
                <option value="street">Tên đường</option>
                <option value="priceAsc">Giá (Thấp đến Cao)</option>
                <option value="priceDesc">Giá (Cao đến Thấp)</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '25px', marginTop: '30px' }}>
              {currentProperties.map(p => (
                <div key={p.property_id} style={glassCard}>
                  {p.image_url ? (
                    <div style={{ height: '200px', backgroundImage: `url(${p.image_url})`, backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: '16px 16px 0 0', margin: '-25px -25px 15px -25px' }} />
                  ) : (
                    <div style={{ height: '200px', background: 'linear-gradient(135deg, #1e293b, #334155)', borderRadius: '16px 16px 0 0', margin: '-25px -25px 15px -25px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>Chưa có hình ảnh</div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <span style={badgeStyle}>{p.type?.toUpperCase()}</span>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>ID: {p.property_id}</span>
                      <button onClick={(e) => toggleWishlist(p.property_id, e)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', padding: 0 }}>
                        {wishlist.includes(p.property_id) ? '💖' : '🤍'}
                      </button>
                    </div>
                  </div>
                  <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', color: '#f8fafc' }}>{p.address_id ? `${p.street_address}, ${p.ward_district}` : 'Chưa cập nhật địa chỉ'}</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <p style={{ color: '#38bdf8', fontWeight: 'bold', fontSize: '1.4rem', margin: 0 }}>{Number(p.price).toLocaleString()} <span style={{ fontSize: '0.9rem', color: '#64748b' }}>VND</span></p>
                    <p style={{ margin: 0, color: '#94a3b8' }}><span style={{ color: '#cbd5e1' }}>{Number(p.area).toFixed(1)}</span> m²</p>
                  </div>
                  <button onClick={() => openPropertyDetail(p)} style={{ ...primaryBtn, background: 'transparent', border: '1px solid #38bdf8', color: '#38bdf8' }}>Xem chi tiết</button>
                </div>
              ))}
              {filteredProperties.length === 0 && <p style={{ color: '#64748b', gridColumn: '1 / -1', textAlign: 'center', padding: '50px' }}>Không có bất động sản nào phù hợp điều kiện.</p>}
            </div>

            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '15px', marginTop: '30px' }}>
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  style={{ ...secondaryBtn, opacity: currentPage === 1 ? 0.5 : 1 }}
                >
                  Trang trước
                </button>
                <span style={{ color: '#cbd5e1', fontSize: '1rem' }}>
                  Trang <strong style={{ color: '#38bdf8' }}>{currentPage}</strong> / {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  style={{ ...secondaryBtn, opacity: currentPage === totalPages ? 0.5 : 1 }}
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'wishlist' && (
          <div className="fade-in">
            <h1 style={titleStyle}>Nhà đất Yêu thích 💖</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '25px', marginTop: '30px' }}>
              {properties.filter(p => wishlist.includes(p.property_id)).map(p => (
                <div key={p.property_id} style={glassCard}>
                  {p.image_url ? (
                    <div style={{ height: '200px', backgroundImage: `url(${p.image_url})`, backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: '16px 16px 0 0', margin: '-25px -25px 15px -25px' }} />
                  ) : (
                    <div style={{ height: '200px', background: 'linear-gradient(135deg, #1e293b, #334155)', borderRadius: '16px 16px 0 0', margin: '-25px -25px 15px -25px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>Chưa có hình ảnh</div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                    <span style={badgeStyle}>{p.type?.toUpperCase()}</span>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.9rem', color: '#94a3b8' }}>ID: {p.property_id}</span>
                      <button onClick={(e) => toggleWishlist(p.property_id, e)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem', padding: 0 }}>💖</button>
                    </div>
                  </div>
                  <h3 style={{ margin: '0 0 10px 0', fontSize: '1.2rem', color: '#f8fafc' }}>{p.address_id ? `${p.street_address}, ${p.ward_district}` : 'Chưa cập nhật địa chỉ'}</h3>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
                    <p style={{ color: '#38bdf8', fontWeight: 'bold', fontSize: '1.4rem', margin: 0 }}>{Number(p.price).toLocaleString()} <span style={{ fontSize: '0.9rem', color: '#64748b' }}>VND</span></p>
                    <p style={{ margin: 0, color: '#94a3b8' }}><span style={{ color: '#cbd5e1' }}>{Number(p.area).toFixed(1)}</span> m²</p>
                  </div>
                  <button onClick={() => openPropertyDetail(p)} style={{ ...primaryBtn, background: 'transparent', border: '1px solid #38bdf8', color: '#38bdf8' }}>Xem chi tiết</button>
                </div>
              ))}
              {properties.filter(p => wishlist.includes(p.property_id)).length === 0 && <p style={{ color: '#64748b', gridColumn: '1 / -1', textAlign: 'center', padding: '50px' }}>Danh sách yêu thích đang trống.</p>}
            </div>
          </div>
        )}

        {activeTab === 'agents' && (
          <div className="fade-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
              <h1 style={{ ...titleStyle, margin: 0 }}>Danh sách Chuyên viên (Agent)</h1>
              {isAdmin && <button onClick={() => setShowAddAgent(true)} style={{ ...primaryBtn, width: 'auto', padding: '12px 25px', background: 'linear-gradient(135deg, #10b981, #059669)' }}>+ Thêm Agent</button>}
            </div>
            <div style={filterRibbon}>
              <input type="text" placeholder="Tìm theo tên..." value={agentSearch} onChange={e => setAgentSearch(e.target.value)} style={inputStyle} />
              <select value={agentSort} onChange={e => setAgentSort(e.target.value)} style={selectStyle}>
                <option value="">Sắp xếp mặc định</option>
                <option value="rating">Đánh giá (Số Sao)</option>
                <option value="experience">Năm kinh nghiệm</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '25px', marginTop: '30px' }}>
              {filteredAgents.map(a => (
                <div key={a.agent_id} onClick={() => setAgentDetail(a)} style={{ ...glassCard, textAlign: 'center', padding: '40px 20px', cursor: 'pointer' }} className="agent-card">
                  <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: 'linear-gradient(135deg, #38bdf8, #3b82f6)', margin: '0 auto 15px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', color: 'white' }}>{a.person_name?.charAt(0)}</div>
                  <h3 style={{ margin: '0 0 5px 0', fontSize: '1.3rem', color: '#f8fafc' }}>{a.person_name}</h3>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginTop: '20px' }}>
                    <div style={{ textAlign: 'center' }}><div style={{ fontSize: '1.5rem', color: '#fbbf24', fontWeight: 'bold' }}>{a.rating ? Number(a.rating).toFixed(1) : 'N/A'}</div><div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase' }}>Rating</div></div>
                    <div style={{ textAlign: 'center' }}><div style={{ fontSize: '1.5rem', color: '#38bdf8', fontWeight: 'bold' }}>{a.years_of_experience || 0}</div><div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase' }}>Years</div></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'customer' && isAdmin && (
          <div className="fade-in">
            <h1 style={titleStyle}>Admin Console (Quản Trị Hệ Thống)</h1>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '40px' }}>
              <div style={{ ...glassCard, padding: '25px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.1), rgba(59, 130, 246, 0.1))', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '1px' }}>🏢 Bất Động Sản</div>
                <div style={{ fontSize: '2rem', fontWeight: '800', color: '#38bdf8' }}>{adminStats.totalProperties}</div>
              </div>
              <div style={{ ...glassCard, padding: '25px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1))', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '1px' }}>👥 Khách Hàng</div>
                <div style={{ fontSize: '2rem', fontWeight: '800', color: '#10b981' }}>{adminStats.totalCustomers}</div>
              </div>
              <div style={{ ...glassCard, padding: '25px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(251, 191, 36, 0.1), rgba(245, 158, 11, 0.1))', border: '1px solid rgba(251, 191, 36, 0.2)' }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '1px' }}>👮 Agents</div>
                <div style={{ fontSize: '2rem', fontWeight: '800', color: '#fbbf24' }}>{adminStats.totalAgents}</div>
              </div>
              <div style={{ ...glassCard, padding: '25px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(244, 63, 94, 0.1), rgba(225, 29, 72, 0.1))', border: '1px solid rgba(244, 63, 94, 0.2)' }}>
                <div style={{ fontSize: '0.85rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '10px', letterSpacing: '1px' }}>📅 Lịch Hẹn Chờ</div>
                <div style={{ fontSize: '2rem', fontWeight: '800', color: '#f43f5e' }}>{adminStats.pendingViewings}</div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'search_users' && (
          <div className="fade-in">
            <h1 style={titleStyle}>Tìm Kiếm Người Dùng</h1>

            <div style={{ ...glassCard, padding: '30px', marginBottom: '40px' }}>
              <h2 style={{ ...titleStyle, fontSize: '1.2rem', marginBottom: '25px', textAlign: 'left' }}>🔍 Tra Cứu Thông Tin Khách Hàng / Chủ Nhà</h2>
              <div style={{ ...filterRibbon, maxWidth: '100%', margin: '0' }}>
              <select value={custSearchBy} onChange={e => setCustSearchBy(e.target.value)} style={selectStyle}>
                <option value="phone">Số Điện thoại</option>
                <option value="email">Email</option>
                <option value="name">Tên</option>
              </select>
              <input type="text" placeholder="Nhập thông tin tra cứu..." value={custSearchTerm} onChange={e => setCustSearchTerm(e.target.value)} style={inputStyle} />
              <button onClick={handleCustomerSearch} style={{ ...primaryBtn, width: '120px' }} disabled={custLoading}>{custLoading ? 'Đang xử lý...' : 'Tra cứu'}</button>
            </div>

            {customerData && customerData.users && customerData.users.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '30px', marginTop: '30px' }}>
                {customerData.users.map((u, index) => (
                  <div key={index} style={glassCard}>
                    <div style={{ borderBottom: '1px solid #334155', paddingBottom: '20px', marginBottom: '20px', display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <h3 style={{ fontSize: '1.5rem', color: '#f8fafc', margin: '0 0 10px' }}>{u.name}</h3>
                        <div style={{ display: 'flex', gap: '20px' }}>
                          <div style={{ color: '#94a3b8' }}><strong style={{ color: '#cbd5e1' }}>Phone:</strong> {u.all_phones || 'N/A'}</div>
                          <div style={{ color: '#94a3b8' }}><strong style={{ color: '#cbd5e1' }}>Email:</strong> {u.all_emails || 'N/A'}</div>
                        </div>
                      </div>
                      <div><span style={{ ...badgeStyle, background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8' }}>{u.role}</span></div>
                    </div>

                    <h4 style={{ color: '#38bdf8', margin: '0 0 15px' }}>Bất động sản hiện đang sở hữu</h4>
                    {customerData.properties && customerData.properties.filter(p => p.person_id === u.person_id && p.ownership_status === 'Current Owner').length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
                        {customerData.properties.filter(p => p.person_id === u.person_id && p.ownership_status === 'Current Owner').map((prop, i) => (
                          <div key={i} style={{ background: 'rgba(15, 23, 42, 0.4)', padding: '15px', borderRadius: '10px', border: '1px solid #334155' }}>
                            <p style={{ margin: '0 0 5px', color: '#f8fafc', fontWeight: 'bold' }}>{prop.street_address}</p>
                            <p style={{ margin: '0 0 10px', color: '#94a3b8', fontSize: '0.9rem' }}>{prop.ward_district}, {prop.city_province}</p>
                            <span style={{ fontSize: '0.8rem', padding: '3px 8px', borderRadius: '4px', background: '#334155' }}>{prop.type?.toUpperCase()}</span>
                          </div>
                        ))}
                      </div>
                    ) : <p style={{ color: '#64748b' }}>Chưa sở hữu tài sản nào.</p>}
                  </div>
                ))}
              </div>
            )}
            </div>
          </div>
        )}

        {activeTab === 'personal' && (
          <div className="fade-in">

            <div style={{ display: 'flex', gap: '20px', marginBottom: '30px', flexWrap: 'wrap' }}>
              <div style={{ ...glassCard, flex: 1, minWidth: '150px', padding: '15px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.1), rgba(59, 130, 246, 0.1))', border: '1px solid rgba(56, 189, 248, 0.2)' }}>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>🏢 Tài sản Sở hữu</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#38bdf8' }}>{ownedProperties.length}</div>
              </div>
              {!isAgent && (
                <>
                  <div style={{ ...glassCard, flex: 1, minWidth: '150px', padding: '15px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.1), rgba(5, 150, 105, 0.1))', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>🛒 Hợp đồng Mua/Thuê</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#10b981' }}>{userContracts.boughtContracts.length}</div>
                  </div>
                  <div style={{ ...glassCard, flex: 1, minWidth: '150px', padding: '15px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(234, 179, 8, 0.1), rgba(202, 138, 4, 0.1))', border: '1px solid rgba(234, 179, 8, 0.2)' }}>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>💰 Hợp đồng Bán/Cho Thuê</div>
                    <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#eab308' }}>{userContracts.soldContracts.length}</div>
                  </div>
                </>
              )}
              {isAgent && (
                <div style={{ ...glassCard, flex: 1, minWidth: '150px', padding: '15px', textAlign: 'center', background: 'linear-gradient(135deg, #f43f5e1a, #e11d481a)', border: '1px solid #f43f5e33' }}>
                  <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>🤝 Hợp đồng Môi giới</div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#f43f5e' }}>{userContracts.agentContracts.length}</div>
                </div>
              )}
              <div style={{ ...glassCard, flex: 1, minWidth: '150px', padding: '15px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.1), rgba(147, 51, 234, 0.1))', border: '1px solid rgba(168, 85, 247, 0.2)' }}>
                <div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase', marginBottom: '5px' }}>💳 Tổng Giao Dịch</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#a855f7' }}>{userContracts.payments.length}</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 1fr) 2fr', gap: '30px', alignItems: 'start' }}>

            <div>
              <h1 style={{ ...titleStyle, marginBottom: '20px' }}>Hồ sơ Cá Nhân</h1>

              <form onSubmit={handleProfileSave} style={{ ...glassCard, padding: '30px' }}>
                <div style={{ marginBottom: '20px' }}>
                   <label style={labelStyle}>Tên Đăng Nhập</label>
                   <div style={{ ...inputStyle, background: 'rgba(51, 65, 85, 0.3)', color: '#94a3b8', border: '1px solid #334155' }}>{profileData.username}</div>
                </div>

                <div style={{ marginBottom: '20px' }}>
                   <label style={labelStyle}>Họ và Tên</label>
                   {isEditingProfile ? (
                     <input type="text" value={profileData.name} onChange={e => setProfileData({ ...profileData, name: e.target.value })} style={{ ...inputStyle, width: '100%' }} required />
                   ) : (
                     <div style={{ ...inputStyle, width: '100%' }}>{profileData.name}</div>
                   )}
                </div>

                <div style={{ marginBottom: '20px' }}>
                   <label style={labelStyle}>Địa chỉ Email</label>
                   {isEditingProfile ? (
                     <input type="email" value={profileData.email} onChange={e => setProfileData({ ...profileData, email: e.target.value })} style={{ ...inputStyle, width: '100%' }} />
                   ) : (
                     <div style={{ ...inputStyle, width: '100%' }}>{profileData.email || '—'}</div>
                   )}
                </div>

                <div style={{ marginBottom: '30px' }}>
                   <label style={labelStyle}>Số Điện Thoại</label>
                   {isEditingProfile ? (
                     <input type="tel" value={profileData.phone} onChange={e => setProfileData({ ...profileData, phone: e.target.value })} style={{ ...inputStyle, width: '100%' }} />
                   ) : (
                     <div style={{ ...inputStyle, width: '100%' }}>{profileData.phone || '—'}</div>
                   )}
                </div>

                {isEditingProfile ? (
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button type="button" onClick={() => setIsEditingProfile(false)} style={{ ...primaryBtn, flex: 1, background: '#334155' }}>Hủy</button>
                    <button type="submit" disabled={isSavingProfile} style={{ ...primaryBtn, flex: 2 }}>{isSavingProfile ? 'Đang cập nhật...' : '✅ Lưu Cập Nhật'}</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setIsEditingProfile(true)} style={{ ...primaryBtn, width: '100%', background: 'rgba(56, 189, 248, 0.1)', color: '#38bdf8', border: '1px solid currentColor' }}>✎ Chỉnh sửa Hồ sơ</button>
                )}
              </form>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>

              {!isAgent && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ ...titleStyle, margin: 0, fontSize: '1.5rem' }}>Tài sản của tôi</h2>
                  <div style={{ display: 'flex', gap: '15px' }}>
                    <select value={ownedPropSort} onChange={e => setOwnedPropSort(e.target.value)} style={{ ...selectStyle, width: 'auto', padding: '8px', fontSize: '0.9rem' }}>
                      <option value="">Sắp xếp mặc định</option>
                      <option value="price-asc">Giá: Thấp đến Cao</option>
                      <option value="price-desc">Giá: Cao đến Thấp</option>
                      <option value="status">Theo Trạng thái</option>
                    </select>
                    <button type="button" onClick={() => setShowPostProperty(true)} style={{ ...primaryBtn, width: 'auto', padding: '10px 20px', background: 'linear-gradient(135deg, #10b981, #059669)', fontSize: '0.9rem' }}>+ Đăng bán BĐS mới</button>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
                  {sortedOwnedProperties.length > 0 ? sortedOwnedProperties.map(p => (
                    <div key={p.property_id} style={{ ...glassCard, padding: '20px' }} className="agent-card">
                      {p.image_url ? (
                        <div style={{ height: '180px', backgroundImage: `url(${p.image_url})`, backgroundSize: 'cover', backgroundPosition: 'center', borderRadius: '16px 16px 0 0', margin: '-20px -20px 15px -20px' }} />
                      ) : (
                        <div style={{ height: '180px', background: 'linear-gradient(135deg, #1e293b, #334155)', borderRadius: '16px 16px 0 0', margin: '-20px -20px 15px -20px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>Chưa có hình ảnh</div>
                      )}
                      <span style={{ ...badgeStyle, float: 'right', background: p.status === 'available' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.2)', color: p.status === 'available' ? '#4ade80' : '#facc15' }}>{p.status}</span>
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
              )}

              {!isAgent && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ ...titleStyle, margin: 0, fontSize: '1.5rem' }}>Lịch sử xem nhà (Lịch cá nhân)</h2>
                  <select value={viewingSort} onChange={e => setViewingSort(e.target.value)} style={{ ...selectStyle, width: 'auto', padding: '8px', fontSize: '0.9rem' }}>
                    <option value="">Sắp xếp mặc định</option>
                    <option value="date-desc">Ngày: Mới nhất</option>
                    <option value="date-asc">Ngày: Cũ nhất</option>
                    <option value="status">Theo Trạng thái</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {sortedViewings.length > 0 ? sortedViewings.map(v => (
                    <div key={v.viewing_id} style={{ ...glassCard, display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px' }}>
                      <div>
                        <h3 style={{ margin: '0 0 5px 0', color: '#f8fafc', fontSize: '1.05rem' }}>{v.type} - {v.street_address}</h3>
                        <p style={{ margin: '0 0 8px 0', color: '#94a3b8', fontSize: '0.85rem' }}>{new Date(v.view_date).toLocaleDateString('vi-VN', { timeZone: 'UTC' })} • Agent: {v.agent_name}</p>
                        <span style={{ ...badgeStyle, fontSize: '0.75rem', background: v.status === 'completed' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.2)', color: v.status === 'completed' ? '#4ade80' : '#facc15' }}>{v.status}</span>
                      </div>
                      <button type="button" onClick={() => { setFeedbackData({ viewing_id: v.viewing_id, status: v.status, feedback: v.feedback || '' }); setShowFeedback(true); }} style={{ ...primaryBtn, width: 'auto', padding: '8px 15px', background: 'transparent', border: '1px solid #38bdf8', color: '#38bdf8', fontSize: '0.85rem' }}>Đánh giá</button>
                    </div>
                  )) : <p style={{ color: '#64748b' }}>Bạn chưa có lịch trình nào.</p>}
                </div>
              </div>
              )}

              <div>
                <h2 style={{ ...titleStyle, margin: '20px 0', fontSize: '1.5rem' }}>Lịch sử Hợp Đồng & Giao Dịch</h2>

                {!isAgent && userContracts.boughtContracts.length > 0 && (
                  <div style={{ ...glassCard, padding: '20px', marginBottom: '20px' }}>
                    <h3 style={{ color: '#10b981', margin: '0 0 15px', fontSize: '1.1rem' }}>🛒 Hợp đồng Đã Mua / Thuê</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={tableStyle}>
                        <thead><tr><th>ID</th><th>Loại</th><th>Bất Động Sản</th><th>Ngày Bắt Đầu</th><th>Giá (VND)</th><th>Chủ Gốc</th></tr></thead>
                        <tbody>
                          {userContracts.boughtContracts.map((c, i) => (
                            <tr key={i}>
                              <td>{c.contract_id}</td>
                              <td><span style={{ fontSize: '0.8rem', padding: '3px 8px', borderRadius: '4px', background: '#334155' }}>{c.contract_type}</span></td>
                              <td>{c.street_address}</td>
                              <td>{c.start_date ? new Date(c.start_date).toLocaleDateString() : '-'}</td>
                              <td style={{ color: '#38bdf8' }}>{Number(c.price).toLocaleString()}</td>
                              <td>{c.owner_name || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {!isAgent && userContracts.soldContracts.length > 0 && (
                  <div style={{ ...glassCard, padding: '20px', marginBottom: '20px' }}>
                    <h3 style={{ color: '#eab308', margin: '0 0 15px', fontSize: '1.1rem' }}>💰 Hợp đồng Đã Bán / Cho Thuê</h3>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={tableStyle}>
                        <thead><tr><th>ID</th><th>Loại</th><th>Bất Động Sản</th><th>Ngày Bắt Đầu</th><th>Giá (VND)</th><th>Người Mua/Thuê</th></tr></thead>
                        <tbody>
                          {userContracts.soldContracts.map((c, i) => (
                            <tr key={i}>
                              <td>{c.contract_id}</td>
                              <td><span style={{ fontSize: '0.8rem', padding: '3px 8px', borderRadius: '4px', background: '#334155' }}>{c.contract_type}</span></td>
                              <td>{c.street_address}</td>
                              <td>{c.start_date ? new Date(c.start_date).toLocaleDateString() : '-'}</td>
                              <td style={{ color: '#38bdf8' }}>{Number(c.price).toLocaleString()}</td>
                              <td>{c.buyer_name || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {isAgent && userContracts.agentContracts.length > 0 && (
                  <div style={{ ...glassCard, padding: '20px', marginBottom: '20px' }}>
                    <h3 style={{ color: '#f43f5e', margin: '0 0 15px', fontSize: '1.1rem' }}>🤝 Lịch sử Môi Giới</h3>
                    <div style={{ overflowX: 'auto', maxHeight: '300px' }}>
                      <table style={tableStyle}>
                        <thead><tr><th>ID</th><th>Loại</th><th>Bất Động Sản</th><th>Ngày Bắt Đầu</th><th>Giá trị</th><th>Khách Mua</th><th>Chủ Nhà</th></tr></thead>
                        <tbody>
                          {userContracts.agentContracts.map((c, i) => (
                            <tr key={i}>
                              <td>{c.contract_id}</td>
                              <td><span style={{ fontSize: '0.8rem', padding: '3px 8px', borderRadius: '4px', background: '#334155' }}>{c.contract_type}</span></td>
                              <td>{c.street_address}</td>
                              <td>{c.start_date ? new Date(c.start_date).toLocaleDateString() : '-'}</td>
                              <td style={{ color: '#f43f5e' }}>{Number(c.price).toLocaleString()}</td>
                              <td>{c.buyer_name || '—'}</td>
                              <td>{c.owner_name || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {userContracts.payments.length > 0 && (
                  <div style={{ ...glassCard, padding: '20px' }}>
                    <h3 style={{ color: '#a855f7', margin: '0 0 15px', fontSize: '1.1rem' }}>💳 Lịch Sử Thanh Toán</h3>
                    <div style={{ overflowY: 'auto', maxHeight: '300px', paddingRight: '10px' }}>
                      <table style={tableStyle}>
                        <thead style={{ position: 'sticky', top: 0, background: '#1e293b', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
                          <tr><th>Giao Dịch ID</th><th>Hợp Đồng</th><th>Ngày Thanh Toán</th><th>Phương Thức</th><th>Số Tiền (VND)</th></tr>
                        </thead>
                        <tbody>
                          {userContracts.payments.map((p, i) => (
                            <tr key={i}>
                              <td>#{p.payment_id}</td>
                              <td>ID: {p.contract_id} ({p.contract_type})</td>
                              <td>{p.payment_date ? new Date(p.payment_date).toLocaleString() : '-'}</td>
                              <td>{p.payment_method}</td>
                              <td style={{ color: '#a855f7', fontWeight: 'bold' }}>{Number(p.amount).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>
        </div>
        )}

        {activeTab === 'agent_schedule' && isAgent && (
          <div className="fade-in">
            <h1 style={titleStyle}>Lịch Làm Việc (Agent View)</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '25px' }}>
              {agentSchedule.length > 0 ? agentSchedule.map(v => (
                <div key={v.viewing_id} style={{ ...glassCard, position: 'relative' }}>
                  <span style={{ ...badgeStyle, position: 'absolute', top: '25px', right: '25px', background: v.status === 'completed' ? 'rgba(34, 197, 94, 0.2)' : (v.status === 'cancelled' ? 'rgba(239, 68, 68, 0.2)' : 'rgba(234, 179, 8, 0.2)'), color: v.status === 'completed' ? '#4ade80' : (v.status === 'cancelled' ? '#ef4444' : '#facc15') }}>{v.status}</span>
                  <h3 style={{ margin: '0 0 10px', color: '#f8fafc', fontSize: '1.2rem', paddingRight: '100px' }}>{v.type} - {v.street_address}</h3>
                  <p style={{ margin: '0 0 15px', color: '#94a3b8', fontSize: '0.9rem' }}>{v.ward_district}, {v.city_province}</p>

                  <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '15px', borderRadius: '10px', marginBottom: '15px' }}>
                    <p style={{ margin: '0 0 5px 0', color: '#cbd5e1' }}><strong style={{ color: '#94a3b8' }}>Khách:</strong> {v.customer_name}</p>
                    <p style={{ margin: '0', color: '#cbd5e1' }}><strong style={{ color: '#94a3b8' }}>SĐT:</strong> {v.customer_phone}</p>
                  </div>

                  <p style={{ margin: '0 0 20px', color: '#38bdf8', fontWeight: 'bold' }}>🕒 {new Date(v.view_date).toLocaleDateString('vi-VN', { timeZone: 'UTC' })} {new Date(v.view_date).toLocaleTimeString('vi-VN', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit' })}</p>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={() => { setAgentFeedbackData({ viewing_id: v.viewing_id, status: 'completed' }); setShowAgentFeedback(true); }} style={{ ...primaryBtn, flex: 1, padding: '10px', background: 'linear-gradient(135deg, #10b981, #059669)', fontSize: '0.9rem' }}>Hoàn thành</button>
                    <button onClick={() => { setAgentFeedbackData({ viewing_id: v.viewing_id, status: 'cancelled' }); setShowAgentFeedback(true); }} style={{ ...secondaryBtn, flex: 1, padding: '10px', color: '#f43f5e', border: '1px solid currentColor', background: 'transparent', fontSize: '0.9rem' }}>Hủy lịch</button>
                  </div>
                </div>
              )) : <p style={{ color: '#64748b' }}>Bạn không có lịch làm việc nào được phân công.</p>}
            </div>
          </div>
        )}
      </div>

      {showBooking && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Lên lịch xem dự án</h2>
            <form onSubmit={handleBookingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div>
                <label style={labelStyle}>Bất động sản (Property):</label>
                <select required value={bookingData.property_id} onChange={e => setBookingData({ ...bookingData, property_id: e.target.value })} style={selectStyle}>
                  <option value="">-- Chọn Bất Động Sản --</option>
                  {properties.map(p => (
                    <option key={p.property_id} value={p.property_id}>{p.type} - {p.street_address} (ID: {p.property_id})</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Chuyên viên (Agent):</label>
                <select required value={bookingData.agent_id} onChange={e => setBookingData({ ...bookingData, agent_id: e.target.value })} style={selectStyle}>
                  <option value="">-- Chọn Agent --</option>
                  {agents.map(a => (
                    <option key={a.agent_id} value={a.agent_id}>{a.person_name} (ID: {a.agent_id})</option>
                  ))}
                </select>
              </div>
              <div><label style={labelStyle}>Ngày xem:</label><input type="datetime-local" required value={bookingData.view_date} onChange={e => setBookingData({ ...bookingData, view_date: e.target.value })} style={inputStyle} /></div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowBooking(false)} style={{ ...primaryBtn, background: '#334155' }}>Hủy</button>
                <button type="submit" style={primaryBtn}>Xác nhận</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showFeedback && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Đánh giá lịch xem</h2>
            <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div><label style={labelStyle}>Trạng thái:</label><select value={feedbackData.status} onChange={e => setFeedbackData({ ...feedbackData, status: e.target.value })} style={selectStyle}><option value="scheduled">Đã lịch trình</option><option value="completed">Hoàn tất</option><option value="cancelled">Hủy</option></select></div>
              <div><label style={labelStyle}>Phản hồi:</label><textarea required value={feedbackData.feedback} onChange={e => setFeedbackData({ ...feedbackData, feedback: e.target.value })} style={{ ...inputStyle, minHeight: '100px' }}></textarea></div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setShowFeedback(false)} style={{ ...primaryBtn, background: '#334155' }}>Hủy</button>
                <button type="submit" style={primaryBtn}>Cập nhật</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAgentFeedback && (
        <div style={modalOverlay}>
          <div style={modalContent}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Cập nhật trạng thái lịch</h2>
            <form onSubmit={handleAgentFeedbackSubmit}>
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Trạng thái Mới:</label>
                <select value={agentFeedbackData.status} onChange={e => setAgentFeedbackData({ ...agentFeedbackData, status: e.target.value })} style={selectStyle}>
                  <option value="pending">Chờ xử lý (Pending)</option>
                  <option value="completed">Đã hoàn thành</option>
                  <option value="cancelled">Khách hủy / Không đến</option>
                </select>
              </div>
              <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
                <button type="button" onClick={() => setShowAgentFeedback(false)} style={{ ...primaryBtn, background: '#334155' }}>Đóng</button>
                <button type="submit" style={primaryBtn}>Lưu Cập Nhật</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showPostProperty && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Đăng Bán Bất Động Sản</h2>
            <form onSubmit={handlePostPropertySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>

              <div><label style={labelStyle}>Số nhà, Hẻm/Ngõ, Tên Đường:</label><input type="text" required placeholder="VD: Số 123, Ngõ 45, Nguyễn Trãi" value={newPropertyData.street} onChange={e => setNewPropertyData({ ...newPropertyData, street: e.target.value })} style={inputStyle} /></div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}><label style={labelStyle}>Phường/Xã, Quận/Huyện:</label><input type="text" required placeholder="VD: Phường Bến Nghé, Quận 1" value={newPropertyData.district} onChange={e => setNewPropertyData({ ...newPropertyData, district: e.target.value })} style={inputStyle} /></div>
                <div style={{ flex: 1 }}><label style={labelStyle}>Tỉnh/Thành phố:</label><input type="text" required placeholder="VD: TP. Hồ Chí Minh" value={newPropertyData.city} onChange={e => setNewPropertyData({ ...newPropertyData, city: e.target.value })} style={inputStyle} /></div>
              </div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}><label style={labelStyle}>Mức Giá (VND):</label><input type="number" required min="0" value={newPropertyData.price} onChange={e => setNewPropertyData({ ...newPropertyData, price: e.target.value })} style={inputStyle} /></div>
                <div style={{ flex: 1 }}><label style={labelStyle}>Diện tích (m²):</label><input type="number" step="0.1" required min="1" value={newPropertyData.area} onChange={e => setNewPropertyData({ ...newPropertyData, area: e.target.value })} style={inputStyle} /></div>
              </div>

              <div>
                <label style={labelStyle}>Loại Bất Động Sản:</label>
                <select value={newPropertyData.type} onChange={e => setNewPropertyData({ ...newPropertyData, type: e.target.value })} style={selectStyle}>
                  <option value="apartment">Căn Hộ (Apartment)</option>
                  <option value="land">Đất Nền (Land)</option>
                  <option value="villa">Biệt Thự (Villa)</option>
                </select>
              </div>

              <div><label style={labelStyle}>Đường dẫn Hình ảnh (Media URL):</label><input type="url" placeholder="VD: https://example.com/image.jpg" value={newPropertyData.image_url} onChange={e => setNewPropertyData({ ...newPropertyData, image_url: e.target.value })} style={inputStyle} /></div>

              <div><label style={labelStyle}>Mô tả mô tả chi tiết:</label><textarea value={newPropertyData.description} onChange={e => setNewPropertyData({ ...newPropertyData, description: e.target.value })} style={{ ...inputStyle, minHeight: '90px', resize: 'vertical' }}></textarea></div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                <button type="button" onClick={() => setShowPostProperty(false)} style={{ ...primaryBtn, background: '#334155' }}>Hủy Bỏ</button>
                <button type="submit" style={{ ...primaryBtn, background: 'linear-gradient(135deg, #10b981, #059669)' }}>Xác Nhận Đăng Bán</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editPropertyData && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, maxWidth: '600px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Cập Nhật Bất Động Sản</h2>
            <form onSubmit={handleEditPropertySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div><label style={labelStyle}>Số nhà, Hẻm/Ngõ, Tên Đường:</label><input type="text" required value={editPropertyData.street_address || ''} onChange={e => setEditPropertyData({ ...editPropertyData, street_address: e.target.value })} style={inputStyle} /></div>

              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}><label style={labelStyle}>Phường/Xã, Quận/Huyện:</label><input type="text" required value={editPropertyData.ward_district || ''} onChange={e => setEditPropertyData({ ...editPropertyData, ward_district: e.target.value })} style={inputStyle} /></div>
                <div style={{ flex: 1 }}><label style={labelStyle}>Tỉnh/Thành phố:</label><input type="text" required value={editPropertyData.city_province || ''} onChange={e => setEditPropertyData({ ...editPropertyData, city_province: e.target.value })} style={inputStyle} /></div>
              </div>

              <div><label style={labelStyle}>Mức Giá mới (VND):</label><input type="number" required min="0" value={editPropertyData.price} onChange={e => setEditPropertyData({ ...editPropertyData, price: e.target.value })} style={inputStyle} /></div>

              <div>
                <label style={labelStyle}>Trạng Thái Hiện Tại:</label>
                <select value={editPropertyData.status} onChange={e => setEditPropertyData({ ...editPropertyData, status: e.target.value })} style={selectStyle}>
                  <option value="available">Đang trống (Available)</option>
                  <option value="rented">Đã cho thuê (Rented)</option>
                  <option value="sold">Đã bán (Sold)</option>
                  <option value="hidden">Ẩn (Hidden)</option>
                </select>
              </div>

              <div><label style={labelStyle}>Đường dẫn Hình ảnh (Media URL):</label><input type="url" placeholder="VD: https://example.com/image.jpg" value={editPropertyData.image_url || ''} onChange={e => setEditPropertyData({ ...editPropertyData, image_url: e.target.value })} style={inputStyle} /></div>

              <div><label style={labelStyle}>Mô tả chi tiết:</label><textarea value={editPropertyData.description || ''} onChange={e => setEditPropertyData({ ...editPropertyData, description: e.target.value })} style={{ ...inputStyle, minHeight: '90px', resize: 'vertical' }}></textarea></div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                <button type="button" onClick={() => setEditPropertyData(null)} style={{ ...primaryBtn, background: '#334155' }}>Đóng</button>
                <button type="submit" style={{ ...primaryBtn, background: 'linear-gradient(135deg, #38bdf8, #818cf8)' }}>Cập Nhật</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {propertyDetail && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, textAlign: 'left', maxHeight: '90vh', overflowY: 'auto' }}>
            {propertyDetail.image_url && (
              <div style={{ height: '250px', backgroundImage: `url(${propertyDetail.image_url})`, backgroundSize: 'cover', backgroundPosition: 'center', margin: '-35px -35px 20px -35px', borderRadius: '20px 20px 0 0' }} />
            )}
            <h2 style={{ marginTop: 0, color: '#f8fafc', marginBottom: '20px' }}>Chi tiết Bất Động Sản</h2>
            <div style={{ marginBottom: '25px', color: '#94a3b8', lineHeight: '1.8', fontSize: '1.05rem', background: '#0f172a', padding: '20px', borderRadius: '10px', border: '1px solid #334155' }}>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>LID:</strong> {propertyDetail.property_id}</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>Loại hình:</strong> {propertyDetail.type?.toUpperCase()}</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>Diện tích:</strong> {Number(propertyDetail.area).toFixed(1)} m²</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>Mức giá:</strong> {Number(propertyDetail.price).toLocaleString()} VND</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>Tình trạng:</strong> <span style={badgeStyle}>{propertyDetail.status}</span></p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>Địa chỉ:</strong> {propertyDetail.street_address}, {propertyDetail.ward_district}, {propertyDetail.city_province}</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '110px' }}>Mô tả:</strong><br /><span style={{ display: 'inline-block', marginTop: '10px' }}>{propertyDetail.description || 'Chưa có thông tin mô tả chi tiết.'}</span></p>
            </div>

            <div style={{ marginBottom: '25px', background: '#0f172a', padding: '20px', borderRadius: '10px', border: '1px solid #334155' }}>
              <h3 style={{ color: '#38bdf8', marginBottom: '15px', marginTop: 0 }}>Lịch sử Giao dịch</h3>
              {historyLoading ? (
                <p style={{ color: '#94a3b8' }}>Đang tải lịch sử...</p>
              ) : historyData && historyData.contractHistory && historyData.contractHistory.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={tableStyle}>
                    <thead>
                      <tr><th>Từ lúc</th><th>Đến lúc</th><th>Loại</th><th>Chủ Gốc</th><th>Người Nhận</th></tr>
                    </thead>
                    <tbody>
                      {historyData.contractHistory.map((c, i) => (
                        <tr key={i}>
                          <td>{c.contract_start ? new Date(c.contract_start).toLocaleDateString() : '-'}</td>
                          <td>{c.contract_end ? new Date(c.contract_end).toLocaleDateString() : '-'}</td>
                          <td>{c.contract_type}</td>
                          <td>{c.owner_at_time || 'Chưa xác định'}</td>
                          <td>{c.buyer_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ color: '#64748b' }}>Chưa có giao dịch lịch sử nào.</p>
              )}

              <h3 style={{ color: '#10b981', marginBottom: '15px', marginTop: '30px' }}>Lịch sử Qua Tay (Sở hữu)</h3>
              {historyLoading ? null : historyData && historyData.ownershipTimeline && historyData.ownershipTimeline.length > 0 ? (
                <div style={{ overflowX: 'auto', maxHeight: '200px', overflowY: 'auto' }}>
                  <table style={tableStyle}>
                    <thead style={{ position: 'sticky', top: 0, background: '#1e293b' }}>
                      <tr><th>Từ ngày</th><th>Đến ngày</th><th>Chủ Sở Hữu</th></tr>
                    </thead>
                    <tbody>
                      {historyData.ownershipTimeline.map((o, i) => (
                        <tr key={i}>
                          <td>{o.owned_from ? new Date(o.owned_from).toLocaleDateString() : '-'}</td>
                          <td>{o.owned_until ? new Date(o.owned_until).toLocaleDateString() : 'Hiện tại'}</td>
                          <td style={{ color: '#10b981', fontWeight: 'bold' }}>{o.owner_name}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ color: '#64748b' }}>Trống trơn (Không có lịch sử sở hữu).</p>
              )}

              <h3 style={{ color: '#a855f7', marginBottom: '15px', marginTop: '30px' }}>Chi tiết Thanh toán</h3>
              {historyLoading ? null : historyData && historyData.paymentBreakdown && historyData.paymentBreakdown.length > 0 ? (
                <div style={{ overflowX: 'auto', maxHeight: '250px', overflowY: 'auto' }}>
                  <table style={tableStyle}>
                    <thead style={{ position: 'sticky', top: 0, background: '#1e293b' }}>
                      <tr><th>Mã Thanh toán</th><th>Hợp đồng số</th><th>Ngày TT</th><th>Số Tiền (VND)</th><th>Phương Thức</th></tr>
                    </thead>
                    <tbody>
                      {historyData.paymentBreakdown.map((p, i) => (
                        <tr key={i}>
                          <td>#{p.payment_id}</td>
                          <td>{p.contract_id}</td>
                          <td>{p.payment_date ? new Date(p.payment_date).toLocaleDateString() : '-'}</td>
                          <td style={{ color: '#a855f7', fontWeight: 'bold' }}>{Number(p.amount).toLocaleString()}</td>
                          <td>{p.payment_method}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p style={{ color: '#64748b' }}>Chưa có thanh toán nào được ghi nhận cho tài sản này.</p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              <button type="button" onClick={() => setPropertyDetail(null)} style={{ ...primaryBtn, background: '#334155' }}>Đóng</button>
              {isAdmin && (
                <button type="button" onClick={() => { setEditPropertyData(propertyDetail); setPropertyDetail(null); }} style={{ ...primaryBtn, background: '#f59e0b' }}>✎ Sửa BĐS (Admin)</button>
              )}
              <button type="button" onClick={() => { setBookingData({ ...bookingData, property_id: propertyDetail.property_id }); setShowBooking(true); setPropertyDetail(null); }} style={primaryBtn}>Lên lịch xem dự án</button>
            </div>
          </div>
        </div>
      )}

      {agentDetail && !editAgentData && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, textAlign: 'center', width: '400px' }}>
            <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'linear-gradient(135deg, #38bdf8, #3b82f6)', margin: '0 auto 20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', color: 'white', boxShadow: '0 10px 25px -5px rgba(56, 189, 248, 0.4)' }}>{agentDetail.person_name?.charAt(0)}</div>
            <h2 style={{ marginTop: 0, color: '#f8fafc', marginBottom: '5px' }}>{agentDetail.person_name}</h2>
            <p style={{ color: '#38bdf8', fontWeight: 'bold', margin: '0 0 20px', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '0.9rem' }}>Chuyên Viên Tư Vấn</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '25px', background: '#0f172a', padding: '15px', borderRadius: '10px', border: '1px solid #334155' }}>
              <div><div style={{ fontSize: '1.5rem', color: '#fbbf24', fontWeight: 'bold' }}>{agentDetail.rating ? Number(agentDetail.rating).toFixed(1) : 'N/A'}</div><div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase' }}>Số Sao</div></div>
              <div><div style={{ fontSize: '1.5rem', color: '#38bdf8', fontWeight: 'bold' }}>{agentDetail.years_of_experience || 0}</div><div style={{ fontSize: '0.8rem', color: '#94a3b8', textTransform: 'uppercase' }}>Kinh Nghiệm</div></div>
            </div>

            <div style={{ textAlign: 'left', marginBottom: '25px', color: '#94a3b8' }}>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '70px' }}>SĐT:</strong> {agentDetail.phone || 'Chưa cập nhật'}</p>
              <p style={{ margin: '0 0 10px' }}><strong style={{ color: '#cbd5e1', display: 'inline-block', width: '70px' }}>Email:</strong> {agentDetail.email || 'Chưa cập nhật'}</p>
            </div>

            {isAdmin && (
              <div style={{ display: 'flex', gap: '10px', marginBottom: '15px' }}>
                <button type="button" onClick={() => setEditAgentData(agentDetail)} style={{ ...primaryBtn, background: '#f59e0b' }}>Sửa</button>
                <button type="button" onClick={() => handleDeleteAgent(agentDetail.agent_id)} style={{ ...primaryBtn, background: '#ef4444' }}>Xóa</button>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" onClick={() => setAgentDetail(null)} style={{ ...primaryBtn, background: '#334155' }}>Đóng lại</button>
              <button type="button" onClick={() => { setBookingData({ ...bookingData, agent_id: agentDetail.agent_id }); setShowBooking(true); setAgentDetail(null); }} style={primaryBtn}>Book lịch Agent</button>
            </div>
          </div>
        </div>
      )}

      {editAgentData && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, maxWidth: '500px' }}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Sửa Agent</h2>
            <form onSubmit={handleEditAgentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div><label style={labelStyle}>Họ và Tên Agent:</label><input type="text" required value={editAgentData.person_name} onChange={e => setEditAgentData({ ...editAgentData, person_name: e.target.value })} style={inputStyle} /></div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}><label style={labelStyle}>Năm kinh nghiệm:</label><input type="number" required min="0" value={editAgentData.years_of_experience || ''} onChange={e => setEditAgentData({ ...editAgentData, years_of_experience: e.target.value })} style={inputStyle} /></div>
                <div style={{ flex: 1 }}><label style={labelStyle}>Rating (1-5):</label><input type="number" step="0.1" required min="1" max="5" value={editAgentData.rating || ''} onChange={e => setEditAgentData({ ...editAgentData, rating: e.target.value })} style={inputStyle} /></div>
              </div>
              <div><label style={labelStyle}>Số ĐT:</label><input type="text" value={editAgentData.phone || ''} onChange={e => setEditAgentData({ ...editAgentData, phone: e.target.value })} style={inputStyle} /></div>
              <div><label style={labelStyle}>Email Liên hệ:</label><input type="email" value={editAgentData.email || ''} onChange={e => setEditAgentData({ ...editAgentData, email: e.target.value })} style={inputStyle} /></div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                <button type="button" onClick={() => setEditAgentData(null)} style={{ ...primaryBtn, background: '#334155' }}>Hủy Bỏ</button>
                <button type="submit" style={{ ...primaryBtn, background: 'linear-gradient(135deg, #f59e0b, #d97706)' }}>Lưu Thay Đổi</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddAgent && (
        <div style={modalOverlay}>
          <div style={{ ...modalContent, maxWidth: '500px' }}>
            <h2 style={{ marginTop: 0, color: '#f8fafc' }}>Thêm Agent Mới</h2>
            <form onSubmit={handleAddAgentSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div><label style={labelStyle}>Họ và Tên Agent:</label><input type="text" required value={newAgentData.name} onChange={e => setNewAgentData({ ...newAgentData, name: e.target.value })} style={inputStyle} /></div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div style={{ flex: 1 }}><label style={labelStyle}>Năm kinh nghiệm:</label><input type="number" required min="0" value={newAgentData.years_of_experience} onChange={e => setNewAgentData({ ...newAgentData, years_of_experience: e.target.value })} style={inputStyle} /></div>
                <div style={{ flex: 1 }}><label style={labelStyle}>Rating (1-5):</label><input type="number" step="0.1" required min="1" max="5" value={newAgentData.rating} onChange={e => setNewAgentData({ ...newAgentData, rating: e.target.value })} style={inputStyle} /></div>
              </div>
              <div><label style={labelStyle}>Số ĐT:</label><input type="text" value={newAgentData.phone} onChange={e => setNewAgentData({ ...newAgentData, phone: e.target.value })} style={inputStyle} /></div>
              <div><label style={labelStyle}>Email Liên hệ:</label><input type="email" value={newAgentData.email} onChange={e => setNewAgentData({ ...newAgentData, email: e.target.value })} style={inputStyle} /></div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '15px' }}>
                <button type="button" onClick={() => setShowAddAgent(false)} style={{ ...primaryBtn, background: '#334155' }}>Hủy Bỏ</button>
                <button type="submit" style={{ ...primaryBtn, background: 'linear-gradient(135deg, #10b981, #059669)' }}>Xác Nhận Thêm</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        .fade-in { animation: fadeIn 0.4s ease-in-out; }
        .agent-card:hover { transform: translateY(-5px); background: rgba(30, 41, 59, 0.8) !important; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        table th { padding: 15px; background: rgba(51, 65, 85, 0.5); color: #94a3b8; font-weight: 600; text-transform: uppercase; font-size: 0.8rem; letter-spacing: 1px; }
        table td { padding: 15px; border-bottom: 1px solid #334155; color: #e2e8f0; }
      `}</style>
    </div>
  );
}

const navBtn = { background: 'transparent', border: 'none', fontSize: '1rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', padding: '8px 12px' };
const titleStyle = { margin: '0 0 30px 0', fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-1px' };
const filterRibbon = { display: 'flex', flexWrap: 'wrap', gap: '15px', background: 'rgba(30, 41, 59, 0.6)', padding: '20px', borderRadius: '15px', border: '1px solid #334155', backdropFilter: 'blur(10px)' };
const inputStyle = { flex: 1, padding: '12px 16px', background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#f8fafc', outline: 'none', fontSize: '1rem', minWidth: '200px' };
const selectStyle = { ...inputStyle, cursor: 'pointer' };
const glassCard = { background: 'rgba(30, 41, 59, 0.4)', border: '1px solid #334155', padding: '25px', borderRadius: '16px', boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)', transition: 'transform 0.2s, background 0.2s' };
const primaryBtn = { width: '100%', padding: '14px', background: 'linear-gradient(135deg, #0ea5e9, #3b82f6)', color: 'white', border: 'none', borderRadius: '8px', fontSize: '1rem', fontWeight: 600, cursor: 'pointer', boxShadow: '0 4px 15px -3px rgba(56, 189, 248, 0.3)', transition: 'all 0.2s' };
const secondaryBtn = { padding: '10px 20px', background: 'rgba(51, 65, 85, 0.5)', color: '#f8fafc', border: '1px solid #475569', borderRadius: '8px', fontSize: '0.95rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' };
const badgeStyle = { background: 'rgba(51, 65, 85, 0.5)', padding: '5px 12px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 600, letterSpacing: '0.5px' };
const modalOverlay = { position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(5px)' };
const modalContent = { background: '#1e293b', border: '1px solid #334155', padding: '35px', borderRadius: '20px', width: '90%', maxWidth: '500px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)' };
const labelStyle = { display: 'block', marginBottom: '5px', fontSize: '0.9rem', color: '#94a3b8' };
const tableStyle = { width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: '600px' };