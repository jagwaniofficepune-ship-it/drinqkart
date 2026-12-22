import { attendanceId } from '../systems/hr/utils/attendanceEmployees'
import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import supabase from '../systems/checklist/SupabaseClient';
import { systems } from '../layout/systemsConfig';
import AddTutorialVideoModal from '../components/AddTutorialVideoModal';
import EmployeeOverviewModal from '../systems/hr/components/EmployeeOverviewModal';
import { showConfirm } from '../context/DialogContext';
import {
  User, Mail, Phone, Shield, Store, Calendar,
  CheckCircle2, XCircle, AlertCircle, ClipboardList,
  Users, Coins, ShoppingCart, ShieldCheck, MessageSquare,
  FileText, Activity, ArrowRight, Check, Pencil, Camera, Upload, X, Loader2,
  Video, Play, ChevronRight, ChevronDown, Info, Sparkles, Plus, PlayCircle, Trash2
} from 'lucide-react';

const SYSTEM_DETAILS = {
  'checklist': {
    name: 'Checklist Delegation',
    desc: 'Manage checklists, delegations, and operational tasks.',
    icon: ClipboardList,
    color: 'text-slate-800 bg-slate-100/80 border-slate-200 hover:bg-slate-200/60'
  },
  'hr': {
    name: 'HR System',
    desc: 'Employee registry, leaves, payroll, and attendance.',
    icon: Users,
    color: 'text-slate-800 bg-slate-100/80 border-slate-200 hover:bg-slate-200/60'
  },
  'inventory': {
    name: 'Snacks Inventory',
    desc: 'Daily logs, form entry, and ledger sheets.',
    icon: Store,
    color: 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100/60'
  },
  'petty-cash': {
    name: 'Petty Cash',
    desc: 'Manage expense tally and counter balances.',
    icon: Coins,
    color: 'text-amber-800 bg-amber-50 border-amber-200 hover:bg-amber-100/60'
  },
  'purchase': {
    name: 'Purchase System',
    desc: 'Indent procurement, approvals, POs, and receiving.',
    icon: ShoppingCart,
    color: 'text-slate-800 bg-slate-100/80 border-slate-200 hover:bg-slate-200/60'
  },
  'master-setting': {
    name: 'Master Settings',
    desc: 'System configuration, shop and counter registries.',
    icon: ShieldCheck,
    color: 'text-slate-800 bg-slate-100/80 border-slate-200 hover:bg-slate-200/60'
  },
  'whatsapp': {
    name: 'WhatsApp Broadcast',
    desc: 'Compose and dispatch bulk campaigns.',
    icon: MessageSquare,
    color: 'text-emerald-800 bg-emerald-50 border-emerald-200 hover:bg-emerald-100/60'
  }
};

const getSystemInfo = (sysKey) => {
  if (SYSTEM_DETAILS[sysKey]) return SYSTEM_DETAILS[sysKey];
  const formattedName = sysKey ? sysKey.split(/[-_.]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : 'System';
  return {
    name: formattedName,
    desc: `${formattedName} Module`,
    icon: Shield,
    color: 'text-slate-800 bg-slate-100/80 border-slate-200 hover:bg-slate-200/60'
  };
};

const parseAccessList = (raw) => {
  if (!raw) return [];
  let current = raw;
  while (typeof current === 'string') {
    try {
      const temp = JSON.parse(current);
      if (temp === current) break;
      current = temp;
    } catch (e) {
      break;
    }
  }
  if (Array.isArray(current)) return current;
  if (current && typeof current === 'object') return Object.keys(current);
  return [];
};

const formatList = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw.flatMap(item => typeof item === 'string' ? item.split(',').map(s => s.trim()) : String(item)).filter(Boolean);
  }
  if (typeof raw === 'string') {
    if (raw.startsWith('[') && raw.endsWith(']')) {
      try {
        const parsed = JSON.parse(raw);
        return formatList(parsed);
      } catch (e) { }
    }
    return raw.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [showAccessDetails, setShowAccessDetails] = useState(false);
  const [activeTaskTab, setActiveTaskTab] = useState('Checklist');
  const overviewInitialMonth = useMemo(() => new Date(), []);
  const overviewEmployee = useMemo(() => ({
    id: profile?.employeeId,
    employee_id: profile?.employeeId,
    name: profile?.userName || profile?.user_name || profile?.username || 'Employee',
    user_name: profile?.userName || profile?.user_name || profile?.username,
    store_name: profile?.shopName || profile?.shop_name || profile?.assigned_shop || '',
    designation: profile?.role || 'User',
    avatar: null,
  }), [profile?.employeeId, profile?.userName, profile?.user_name, profile?.username, profile?.shopName, profile?.shop_name, profile?.assigned_shop, profile?.role]);
  const [permissions, setPermissions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Toggle mode inside Profile Page div: 'overview' | 'training' | 'deduction'
  const [profileMode, setProfileMode] = useState('overview');
  const [deductionsList, setDeductionsList] = useState([]);
  const [deductionsLoading, setDeductionsLoading] = useState(false);

  // Selected main system page for Training/Tutorial Videos
  const [selectedSystem, setSelectedSystem] = useState(systems[0]);

  // Sync mode and selected system with URL parameters
  const location = useLocation();
  const navigate = useNavigate();

  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const urlMode = searchParams.get('mode') || searchParams.get('tab');
  const urlSys = searchParams.get('sys');

  useEffect(() => {
    if (location.pathname === '/training' || urlMode === 'training') {
      setProfileMode('training');
    } else {
      setProfileMode('overview');
    }
  }, [location.pathname, urlMode]);

  useEffect(() => {
    if (urlSys) {
      const match = systems.find(s => s.id === urlSys);
      if (match) setSelectedSystem(match);
    }
  }, [urlSys]);

  const handleModeToggle = (mode) => {
    setProfileMode(mode);
    if (mode === 'training') {
      navigate(`/systems/profile?mode=training&sys=${selectedSystem.id}`, { replace: true });
    } else {
      navigate('/systems/profile', { replace: true });
    }
  };
  const [videosList, setVideosList] = useState([]);
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [isAddVideoModalOpen, setIsAddVideoModalOpen] = useState(false);

  // States for unified task filters
  const [taskSystemFilter, setTaskSystemFilter] = useState('Checklist');
  const [taskStatusFilter, setTaskStatusFilter] = useState('all');
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [allEmployeesList, setAllEmployeesList] = useState([]);

  // States for profile picture upload modal
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageUploadError, setImageUploadError] = useState('');
  const [imageUploadSuccess, setImageUploadSuccess] = useState(false);
  const [imageError, setImageError] = useState(false);

  const extractSystemsAccess = (accessList) => {
    const list = parseAccessList(accessList);
    const extractedSystems = [...new Set(list.map(item => {
      if (typeof item !== 'string') return '';
      const firstWord = item.split('.')[0].toLowerCase().trim();
      return firstWord;
    }).filter(Boolean))];

    setPermissions(extractedSystems);
  };

  const openImageModal = () => {
    setSelectedFile(null);
    setPreviewUrl(profile?.profileImage || '');
    setImageUploadError('');
    setImageUploadSuccess(false);
    setIsImageModalOpen(true);
  };

  const closeImageModal = () => {
    if (uploadingImage) return;
    setIsImageModalOpen(false);
    setSelectedFile(null);
    setPreviewUrl('');
    setImageUploadError('');
    setImageUploadSuccess(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setImageUploadError('Please select a valid image file (JPG, PNG, WEBP, etc.).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setImageUploadError('File size exceeds 5MB limit. Please select a smaller image.');
      return;
    }

    setImageUploadError('');
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleUploadImage = async () => {
    if (!selectedFile || !profile?.userName) return;

    setUploadingImage(true);
    setImageUploadError('');
    setImageUploadSuccess(false);

    try {
      const fileExt = selectedFile.name.split('.').pop();
      const sanitizedName = profile.userName.toLowerCase().replace(/[^a-z0-9]/g, '_');
      const fileName = `${sanitizedName}_${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      let bucket = 'profiles';
      let { data: uploadData, error: uploadErr } = await supabase.storage
        .from(bucket)
        .upload(filePath, selectedFile, { cacheControl: '3600', upsert: true });

      if (uploadErr) {
        bucket = 'checklist';
        const fallbackRes = await supabase.storage
          .from(bucket)
          .upload(filePath, selectedFile, { cacheControl: '3600', upsert: true });
        uploadData = fallbackRes.data;
        uploadErr = fallbackRes.error;
      }

      if (uploadErr) {
        throw new Error(uploadErr.message || 'Failed to upload profile picture.');
      }

      const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath);
      const publicUrl = urlData?.publicUrl;

      if (!publicUrl) {
        throw new Error('Failed to generate public URL for uploaded profile picture.');
      }

      await supabase
        .from('users')
        .update({ profile_image: publicUrl })
        .ilike('user_name', profile.userName);

      setProfile(prev => ({ ...prev, profileImage: publicUrl }));
      setImageError(false);
      localStorage.setItem('profile_image', publicUrl);
      window.dispatchEvent(new Event('profile_image_updated'));

      const userRaw = localStorage.getItem('user');
      if (userRaw) {
        try {
          const parsed = JSON.parse(userRaw);
          parsed.profile_image = publicUrl;
          localStorage.setItem('user', JSON.stringify(parsed));
        } catch (e) { }
      }

      const dkUserRaw = localStorage.getItem('drinqkart_user');
      if (dkUserRaw) {
        try {
          const parsed = JSON.parse(dkUserRaw);
          parsed.profile_image = publicUrl;
          localStorage.setItem('drinqkart_user', JSON.stringify(parsed));
        } catch (e) { }
      }

      setImageUploadSuccess(true);
      setTimeout(() => { closeImageModal(); }, 1200);

    } catch (err) {
      console.error('Error uploading profile picture:', err);
      setImageUploadError(err.message || 'An error occurred while uploading profile picture.');
    } finally {
      setUploadingImage(false);
    }
  };

  useEffect(() => {
    try {
      let localUser = null;
      const userRaw = localStorage.getItem('user');
      if (userRaw) {
        try { localUser = JSON.parse(userRaw); } catch (e) { }
      }
      if (!localUser) {
        const drinqUserRaw = localStorage.getItem('drinqkart_user');
        if (drinqUserRaw) {
          try { localUser = JSON.parse(drinqUserRaw); } catch (e) { }
        }
      }
      if (!localUser) {
        const cuRaw = localStorage.getItem('currentUser');
        if (cuRaw) {
          try { localUser = JSON.parse(cuRaw); } catch (e) { }
        }
      }

      const userName = localUser?.username || localUser?.name || localUser?.user_name ||
        localStorage.getItem('user_name') || localStorage.getItem('user-name') ||
        localStorage.getItem('currentUserName') || 'Guest';

      const email = localUser?.email_id || localUser?.email || localStorage.getItem('email_id') || 'N/A';
      const number = localUser?.number || localUser?.phone || localStorage.getItem('number') || 'N/A';
      const role = localUser?.role || localStorage.getItem('role') || localStorage.getItem('currentUserRole') || 'User';
      const employeeId = attendanceId(localUser?.employee_id ?? localStorage.getItem('employee_id'));
      const profileImage = localUser?.profile_image || localStorage.getItem('profile_image') || '';

      const shopAccess = localUser?.shops || localUser?.shop_name || localUser?.user_access || localStorage.getItem('shop_name') || localStorage.getItem('user_access') || 'N/A';
      const counterAccess = localUser?.counter_access || localUser?.counterAccess || parseAccessList(localStorage.getItem('counter_access'));

      const accessStrings = localUser?.master_user_system_page_access || parseAccessList(localStorage.getItem('master_user_system_page_access'));

      const userProfile = {
        userName,
        email,
        number,
        role,
        shopAccess,
        counterAccess,
        profileImage,
        employeeId,
        accessStrings
      };
      setProfile(userProfile);
      extractSystemsAccess(accessStrings);
      fetchDatabaseData(userName, employeeId);
    } catch (e) {
      console.error('Error loading profile from localStorage:', e);
      setError(`Storage parsing error: ${e.message}`);
      setLoading(false);
    }
  }, []);

  const fetchDatabaseData = async (userName, employeeId) => {
    setLoading(true);
    try {
      const userRaw = localStorage.getItem('user');
      let localRole = 'User';
      if (userRaw) {
        try { localRole = JSON.parse(userRaw)?.role || localRole; } catch (e) { }
      }
      const currentRole = (profile?.role || localRole || localStorage.getItem('role') || localStorage.getItem('currentUserRole') || 'User').toLowerCase().trim();
      const isAdmin = currentRole === 'admin' || currentRole === 'masteradmin' || currentRole === 'superadmin' || currentRole === 'hod';

      if (isAdmin) {
        supabase.from('users').select('user_name').then(({ data: uData }) => {
          if (uData) {
            const list = [...new Set(uData.map(u => u.user_name).filter(Boolean))];
            setAllEmployeesList(list);
          }
        });
      }

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      // 1. Fetch user data first
      const { data: dbUser } = await supabase.from('users').select('*').ilike('user_name', userName).maybeSingle();

      // 2. Resolve employee_id & name_as_per_aadhar & mobile_no from hr_management_employees
      const empIdStr = employeeId;
      let empAadharName = '';
      let hrMobile = '';

      if (empIdStr && empIdStr !== 'N/A') {
        const { data: hrEmp } = await supabase
          .from('hr_management_employees')
          .select('employee_id, name_as_per_aadhar, mobile_no')
          .eq('employee_id', empIdStr)
          .maybeSingle();
        if (hrEmp) {
          empAadharName = hrEmp.name_as_per_aadhar || '';
          hrMobile = (hrEmp.mobile_no || '').toString().trim();
        }
      }
      if (!empAadharName && userName) {
        const { data: hrEmpName } = await supabase
          .from('hr_management_employees')
          .select('employee_id, name_as_per_aadhar, mobile_no')
          .ilike('name_as_per_aadhar', `%${userName}%`)
          .maybeSingle();
        if (hrEmpName) {
          empAadharName = hrEmpName.name_as_per_aadhar || '';
          if (!hrMobile) hrMobile = (hrEmpName.mobile_no || '').toString().trim();
        }
      }

      const finalMobile = hrMobile || (dbUser?.number || dbUser?.phone || dbUser?.mobile || '').toString().trim();

      // Keep users table and localStorage in sync if mobile number changed
      if (dbUser && finalMobile && dbUser.number !== finalMobile) {
        supabase.from('users').update({ number: finalMobile }).eq('id', dbUser.id).then();
      }

      if (finalMobile) {
        localStorage.setItem('number', finalMobile);
        ['user', 'drinqkart_user', 'currentUser'].forEach(key => {
          const raw = localStorage.getItem(key);
          if (raw) {
            try {
              const obj = JSON.parse(raw);
              obj.number = finalMobile;
              obj.phone = finalMobile;
              obj.mobile_no = finalMobile;
              localStorage.setItem(key, JSON.stringify(obj));
            } catch (e) { }
          }
        });
      }

      if (dbUser) {
        const fetchedImage = dbUser.profile_image || dbUser.profile_pic || dbUser.image_url || '';
        if (fetchedImage) {
          localStorage.setItem('profile_image', fetchedImage);
          window.dispatchEvent(new Event('profile_image_updated'));
        }
        setProfile(prev => ({
          ...prev,
          userName: dbUser.user_name || dbUser.username || dbUser.name || prev?.userName,
          email: dbUser.email_id || dbUser.email || prev?.email,
          number: finalMobile || prev?.number,
          role: dbUser.role || prev?.role,
          primaryShop: dbUser.shop_name || prev?.primaryShop,
          userAccess: dbUser.user_access || dbUser.user_Access || prev?.userAccess,
          shopAccess: [dbUser.shop_name, dbUser.user_access, dbUser.user_Access].filter(Boolean).join(', ') || prev?.shopAccess,
          counterAccess: dbUser.counter_access || dbUser.counterAccess || prev?.counterAccess,
          accessStrings: dbUser.master_user_system_page_access || prev?.accessStrings
        }));

        if (dbUser.master_user_system_page_access) {
          extractSystemsAccess(dbUser.master_user_system_page_access);
        }
      }

      // 3. Prepare task queries
      let checklistQuery = supabase.from('checklist').select('*').is('submission_date', null);
      if (!isAdmin) {
        const cFilters = [`name.ilike.%${userName}%`, `given_by.ilike.%${userName}%`];
        if (empAadharName) {
          cFilters.push(`name.ilike.%${empAadharName}%`, `given_by.ilike.%${empAadharName}%`);
        }
        checklistQuery = checklistQuery.or(cFilters.join(','));
      }

      let delegationQuery = supabase.from('delegation').select('*').is('submission_date', null);
      if (!isAdmin) {
        const dFilters = [`name.ilike.%${userName}%`, `assigned_person.ilike.%${userName}%`, `given_by.ilike.%${userName}%`];
        if (empAadharName) {
          dFilters.push(`name.ilike.%${empAadharName}%`, `assigned_person.ilike.%${empAadharName}%`, `given_by.ilike.%${empAadharName}%`);
        }
        delegationQuery = delegationQuery.or(dFilters.join(','));
      }

      let workQuery = supabase.from('work_task_new').select('*, task_assignments:assignment_id(id, manager_name, master_work_tasks:task_id(id, proof_required))').eq('current_date', todayStr).is('submission_date', null);
      if (!isAdmin) {
        if (empAadharName) {
          workQuery = workQuery.or(`name.ilike.%${userName}%,name.ilike.%${empAadharName}%`);
        } else {
          workQuery = workQuery.ilike('name', `%${userName}%`);
        }
      }

      const [checklistRes, delegationRes, workRes] = await Promise.all([
        checklistQuery, delegationQuery, workQuery
      ]);

      const parseTaskDate = (str) => {
        if (!str) return null;
        try {
          if (typeof str === 'string' && str.includes('-') && !str.includes('T') && !str.includes(' ')) {
            const parts = str.split('-');
            const d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
            if (!isNaN(d.getTime())) { d.setHours(0, 0, 0, 0); return d; }
          }
          const d = new Date(str);
          if (!isNaN(d.getTime())) { d.setHours(0, 0, 0, 0); return d; }
          return null;
        } catch (e) {
          return null;
        }
      };

      const todayObj = todayStart;

      const checklistTasks = (checklistRes.data || []).map(t => {
        const pDate = parseTaskDate(t.date || t.created_at);
        if (pDate && pDate > todayObj) return null;
        const desc = t.task || t.checklist_task || t.description || 'Checklist Task';
        return {
          id: t.id, task: desc, description: desc, system: 'Checklist', systemType: 'Checklist',
          shop: t.shop_name || t.shop || 'N/A', assignedTo: t.name || 'N/A', givenBy: t.given_by || 'N/A', plannedDate: t.date, dynamicTag: 'Active', tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
        };
      }).filter(Boolean);

      const delegationTasks = (delegationRes.data || []).map(t => {
        const pDate = parseTaskDate(t.task_date || t.created_at);
        if (pDate && pDate > todayObj) return null;
        const desc = t.task_description || t.task || t.description || 'Delegation Task';
        return {
          id: t.id, task: desc, description: desc, system: 'Delegation', systemType: 'Delegation',
          shop: t.shop_name || t.shop || 'N/A', assignedTo: t.assigned_person || t.name || 'N/A', givenBy: t.given_by || 'N/A', plannedDate: t.task_date, dynamicTag: 'Active', tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
        };
      }).filter(Boolean);

      const workTasks = (workRes.data || []).map(t => {
        const pDate = parseTaskDate(t.current_date || t.created_at);
        if (pDate && pDate > todayObj) return null;
        const desc = t.task_description || t.task || t.description || 'Work Task';
        return {
          id: t.id, task: desc, description: desc, system: 'Work', systemType: 'Work',
          shop: t.shop_name || t.shop || 'N/A', assignedTo: t.name || 'N/A', givenBy: t.manager_name || 'N/A', plannedDate: t.current_date, dynamicTag: 'Active', tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200'
        };
      }).filter(Boolean);

      const allCompiled = [...checklistTasks, ...delegationTasks, ...workTasks];
      setTasks(allCompiled);

    } catch (err) {
      console.error('Error fetching database data:', err);
      setError(`Database loading error: ${err.message || String(err)}`);
    } finally {
      setLoading(false);
    }
  };

  // Fetch tutorial videos list for selected main system page
  const fetchMainPageVideos = async (sys) => {
    if (!sys) return;
    setLoadingVideo(true);
    setVideosList([]);

    const targetKey = sys.base;

    try {
      const { data } = await supabase
        .from('page_tutorial_videos')
        .select('*')
        .or(`system_id.eq.${sys.id},page_key.eq.${targetKey}`)
        .order('created_at', { ascending: false });

      let list = data || [];

      // Check localStorage fallback array
      const localKey = `drinqkart_tutorial_videos_${sys.id}`;
      const localRaw = localStorage.getItem(localKey) || localStorage.getItem(`drinqkart_tutorial_video_${targetKey}`);
      if (localRaw) {
        try {
          const parsed = JSON.parse(localRaw);
          const localItems = Array.isArray(parsed) ? parsed : [parsed];
          localItems.forEach(item => {
            if (item && item.video_url && !list.some(v => v.video_url === item.video_url)) {
              list.push(item);
            }
          });
        } catch (e) { }
      }

      setVideosList(list);
    } catch (err) {
      console.warn('Error fetching videos for main page:', err);
    } finally {
      setLoadingVideo(false);
    }
  };

  const handleDeleteVideo = async (videoItem) => {
    const ok = await showConfirm({
      title: "Delete Training Video",
      message: "Are you sure you want to delete this training video?",
      confirmText: "Delete",
      type: "danger"
    });
    if (!ok) return;

    try {
      if (videoItem.id) {
        const { error: delErr } = await supabase
          .from('page_tutorial_videos')
          .delete()
          .eq('id', videoItem.id);

        if (delErr) {
          console.error('Error deleting video from database:', delErr);
        }
      }

      const localKey = `drinqkart_tutorial_videos_${selectedSystem.id}`;
      const localRaw = localStorage.getItem(localKey);
      if (localRaw) {
        try {
          const parsed = JSON.parse(localRaw);
          if (Array.isArray(parsed)) {
            const filtered = parsed.filter(v => v.video_url !== videoItem.video_url);
            localStorage.setItem(localKey, JSON.stringify(filtered));
          }
        } catch (e) { }
      }

      const targetKey = selectedSystem.base;
      localStorage.removeItem(`drinqkart_tutorial_video_${targetKey}`);

      setVideosList(prev => prev.filter(v => (v.id && v.id !== videoItem.id) || (v.video_url && v.video_url !== videoItem.video_url)));
    } catch (err) {
      console.error('Failed to delete video:', err);
    }
  };

  useEffect(() => {
    if (profileMode === 'training' && selectedSystem) {
      fetchMainPageVideos(selectedSystem);
    }
  }, [profileMode, selectedSystem]);

  const getEmbedUrl = (url, type) => {
    if (!url) return '';
    if (type === 'file') return url;
    const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=0&rel=0`;
    }
    const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (vimeoMatch && vimeoMatch[1]) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }
    return url;
  };

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <div className="bg-rose-50 border border-rose-200 rounded-3xl p-8 shadow-sm">
          <AlertCircle className="w-12 h-12 mx-auto text-rose-500 mb-4 animate-bounce" />
          <h2 className="text-lg font-bold text-rose-900">Profile Loading Interrupted</h2>
          <p className="text-xs text-rose-700 mt-2 font-medium bg-white/50 py-3 px-4 rounded-xl border border-rose-100 max-w-md mx-auto font-mono text-left break-words">
            {error}
          </p>
          <button onClick={() => window.location.reload()} className="mt-6 px-6 py-2 bg-rose-600 text-white rounded-full text-xs font-bold hover:bg-rose-700 shadow-sm">
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const formattedPrimaryShops = [...new Set(formatList(profile.primaryShop))];
  const formattedUserAccess = [...new Set(formatList(profile.userAccess))];
  const formattedShops = [...new Set([...formattedPrimaryShops, ...formattedUserAccess])];
  const formattedCounters = [...new Set(formatList(profile.counterAccess))];

  const role = (profile.role || localStorage.getItem('role') || localStorage.getItem('currentUserRole') || 'User').toLowerCase().trim();
  const isAdmin = role === 'admin' || role === 'masteradmin' || role === 'superadmin' || role === 'hod';

  let rawAccess = profile.accessStrings || localStorage.getItem('master_user_system_page_access') || [];
  if (typeof rawAccess === 'string') {
    try { rawAccess = JSON.parse(rawAccess); } catch (e) { rawAccess = []; }
  }
  if (!Array.isArray(rawAccess) && rawAccess && typeof rawAccess === 'object') {
    rawAccess = Object.keys(rawAccess);
  }
  const userPermittedSystems = Array.isArray(rawAccess)
    ? [...new Set(rawAccess.map(item => typeof item === 'string' ? item.split('.')[0].toLowerCase().trim() : '').filter(Boolean))]
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col gap-6 bg-[#f8fafc] min-h-screen font-sans animate-in fade-in duration-300">

      {/* --- TOGGLE SWITCH BAR INSIDE PROFILE PAGE CONTAINER DIV --- */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-2xs border border-slate-200/90 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-900 text-amber-400 rounded-xl shadow-2xs">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-950 tracking-tight">
              User Profile & System Training
            </h2>
            <p className="text-xs text-slate-500 font-semibold">
              Switch between your profile overview and main system tutorial videos
            </p>
          </div>
        </div>

        {/* Dynamic Mode Toggle Switch inside Profile Page Div */}
        <div className="relative flex items-center p-1 bg-slate-100 rounded-full border border-slate-200/80 w-full sm:w-auto overflow-hidden">
          <div
            aria-hidden="true"
            className={`absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-out ${
              profileMode === 'training' ? 'translate-x-full' : 'translate-x-0'
            }`}
          />
          <button
            type="button"
            onClick={() => handleModeToggle('overview')}
            style={{ borderRadius: '9999px' }}
            className={`relative z-10 flex-1 sm:min-w-[140px] px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
              profileMode === 'overview' ? 'text-indigo-700' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span>Profile Overview</span>
          </button>

          <button
            type="button"
            onClick={() => handleModeToggle('training')}
            style={{ borderRadius: '9999px' }}
            className={`relative z-10 flex-1 sm:min-w-[140px] px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors duration-200 cursor-pointer flex items-center justify-center gap-1.5 ${
              profileMode === 'training' ? 'text-rose-600' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>Training Videos</span>
          </button>
        </div>
      </div>

      {/* --- CONTENT CONDITIONAL RENDER BASED ON TOGGLE --- */}
      {profileMode === 'deduction' ? (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-800">Monthly Deductions Breakdown</h2>
              <p className="text-xs text-slate-500">Complete list of advances, breakages, medical, and late-minute penalties</p>
            </div>
          </div>
          {deductionsLoading ? (
            <div className="py-8 text-center text-xs text-slate-500">Loading deductions...</div>
          ) : deductionsList.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">No deductions found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3">Category / Type</th>
                    <th className="py-2 px-3">Value / Amount</th>
                    <th className="py-2 px-3">Reason / Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deductionsList.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50">
                      <td className="py-2 px-3 font-mono text-slate-700">{item.date}</td>
                      <td className="py-2 px-3 font-semibold text-slate-800">{item.type}</td>
                      <td className="py-2 px-3 font-bold text-rose-600">{item.value}</td>
                      <td className="py-2 px-3 text-slate-600">{item.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}

      {profileMode === 'training' ? (
        /* --- TRAINING / TUTORIAL VIDEOS MODE (MAIN SYSTEM PAGES ONLY - NO SUB-PAGES) --- */
        <div className="grid grid-cols-1 gap-6 items-start animate-in fade-in duration-200">

          {/* Right Viewport: Main System Video Player & YouTube (YT) Cards Grid */}
          <div className="bg-slate-950 rounded-3xl p-6 border border-slate-800 text-white flex flex-col gap-6 relative min-h-[500px] shadow-xl">

            {/* Header: Selected Page Title + Add Video Button (Admin Only) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-600 text-white rounded-xl shadow-md">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider block">
                    System Training Module
                  </span>
                  <h2 className="text-lg font-black text-white tracking-tight">
                    {selectedSystem.label} Training Videos
                  </h2>
                </div>
              </div>

              {/* Add Video Button - Accessible ONLY to Admin */}
              {isAdmin && (
                <button
                  onClick={() => setIsAddVideoModalOpen(true)}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Video</span>
                </button>
              )}
            </div>

            {loadingVideo ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 py-20 text-slate-400">
                <span className="w-8 h-8 border-3 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
                <span className="text-xs font-bold">Loading training videos for {selectedSystem.label}...</span>
              </div>
            ) : videosList.length > 0 ? (
              /* --- YOUTUBE (YT) CARD FORMAT GRID --- */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {videosList.map((v, idx) => (
                  <div key={v.id || idx} className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 shadow-md flex flex-col justify-between hover:border-slate-700 transition-all group">

                    {/* YT Video Thumbnail / Embedded Box */}
                    <div className="w-full bg-black aspect-video relative overflow-hidden">
                      {v.video_type === 'file' ? (
                        <video
                          controls
                          preload="metadata"
                          src={v.video_url}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <iframe
                          src={getEmbedUrl(v.video_url, v.video_type)}
                          title={v.title || v.page_name || 'Tutorial Video'}
                          className="w-full h-full border-0"
                          allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      )}

                      {/* Admin Delete Video Button */}
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteVideo(v)}
                          title="Delete Video"
                          className="absolute top-2 right-2 p-1.5 bg-rose-600/90 hover:bg-rose-700 text-white rounded-lg transition-all shadow-md cursor-pointer opacity-90 hover:opacity-100 hover:scale-105"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* YT Card Body Details */}
                    <div className="p-3 flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs font-black text-white leading-snug group-hover:text-amber-400 transition-colors line-clamp-1">
                          {v.title || `${selectedSystem.label} Guide #${idx + 1}`}
                        </h4>
                      </div>

                      <div className="flex items-center justify-between text-[10px] font-medium text-slate-400">
                        <span>By: <strong className="text-slate-200 font-bold">{v.created_by || 'Admin'}</strong></span>
                        <span className="font-mono text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-300">
                          {v.updated_at ? new Date(v.updated_at).toLocaleDateString() : 'Active'}
                        </span>
                      </div>

                      {v.description && (
                        <p className="text-[11px] text-slate-300 font-medium line-clamp-2 bg-slate-950/60 p-2 rounded-lg border border-slate-800/80 leading-relaxed">
                          {v.description}
                        </p>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            ) : (
              /* Empty state when no video uploaded */
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-4 border border-dashed border-slate-800 rounded-2xl bg-slate-900/50 my-6">
                <div className="p-4 bg-slate-800/80 rounded-full text-slate-400 border border-slate-700">
                  <Video className="w-10 h-10 text-amber-400/70" />
                </div>
                <div className="max-w-md flex flex-col gap-1">
                  <h4 className="text-base font-black text-white">No Training Videos Uploaded Yet</h4>
                  <p className="text-xs text-slate-400 font-medium">
                    There are currently no training videos available for <strong className="text-amber-400 font-bold">{selectedSystem.label}</strong>.
                    {isAdmin ? ' Click the "Add Video" button above to upload one.' : ' Admins can add training videos for this page.'}
                  </p>
                </div>
              </div>
            )}

          </div>

        </div>
      ) : (
        /* --- MY PROFILE OVERVIEW MODE --- */
        <div className="flex flex-col gap-6 animate-in fade-in duration-200">

          {/* 1. Hero Profile Header */}
          <div className="bg-white rounded-2xl p-5 shadow-2xs border border-slate-200/90">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0 group">
                  {(profile.profileImage || profile.profile_image || profile.avatar_url || profile.employeeImage || profile.employee_image || profile.photo_url) && !imageError ? (
                    <img
                      src={profile.profileImage || profile.profile_image || profile.avatar_url || profile.employeeImage || profile.employee_image || profile.photo_url}
                      alt={profile.userName}
                      onError={() => setImageError(true)}
                      className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-slate-900 text-white flex items-center justify-center font-black text-xl tracking-tight select-none">
                      {profile.userName?.slice(0, 2).toUpperCase() || 'U'}
                    </div>
                  )}
                  <button
                    onClick={openImageModal}
                    type="button"
                    title="Edit Profile Picture"
                    style={{ borderRadius: '50%' }}
                    className="absolute -bottom-1 -right-1 w-6 h-6 !rounded-full bg-slate-900 text-amber-400 border-2 border-white shadow-sm hover:bg-slate-800 transition-all flex items-center justify-center cursor-pointer opacity-0 group-hover:opacity-100"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-lg sm:text-xl font-black text-slate-950 tracking-tight truncate">
                      {profile.userName || 'User Name'}
                    </h1>
                    <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
                      Active
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 font-medium capitalize truncate mt-0.5">
                    {profile.role || 'User'}
                    {(profile.shopName || profile.shop_name || profile.assigned_shop) ? ` • ${profile.shopName || profile.shop_name || profile.assigned_shop}` : ''}
                  </p>
                </div>
              </div>

              <span className="bg-slate-100 text-slate-600 font-mono text-xs font-semibold px-3 py-1.5 rounded-xl shrink-0">
                ID: {profile.employeeId || 'N/A'}
              </span>
            </div>

            <div className="border-t border-slate-100 my-4" />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-medium">
              <div className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{profile.number && profile.number !== 'N/A' ? profile.number : (profile.email || 'N/A')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  Joined: {profile.joined_at || profile.created_at
                    ? new Date(profile.joined_at || profile.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
                    : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Collapsible Summary Pill Bar (Mobile) */}
          <div className="md:hidden bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAccessDetails(prev => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors cursor-pointer text-left"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-amber-50 text-amber-800 border border-amber-200/80 text-xs font-bold px-3 py-1 rounded-lg">
                  {(profile.primaryShop || profile.shop_name || profile.assigned_shop)
                    ? `${profile.primaryShop || profile.shop_name || profile.assigned_shop}`
                    : (formatList(profile.shopAccess || profile.shopName).length > 0 ? `${formatList(profile.shopAccess || profile.shopName)[0]} Shop` : '0 Shops')}
                </span>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-xs font-bold px-3 py-1 rounded-lg">
                  {permissions.length} Systems
                </span>
              </div>
              <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${showAccessDetails ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showAccessDetails && (
            <div className="md:hidden bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 space-y-4 animate-in fade-in duration-200">
              {/* Shop Header: Primary Shop & Access Shop */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-amber-50/60 border border-amber-200/70 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-amber-700 font-semibold uppercase">Primary Shop</div>
                  <div className="font-bold text-slate-900 mt-0.5 truncate">
                    {profile.primaryShop || profile.shop_name || profile.assigned_shop || 'None'}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Access Shop</div>
                  <div className="font-bold text-slate-900 mt-0.5 truncate">
                    {Array.from(new Set(formatList(profile.shopAccess || profile.shopName))).length > 0 ? Array.from(new Set(formatList(profile.shopAccess || profile.shopName))).join(', ') : 'None'}
                  </div>
                </div>
              </div>

              {/* Authorized Systems */}
              {permissions.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {permissions.map((sysKey) => {
                    const info = getSystemInfo(sysKey);
                    const SysIcon = info.icon;
                    return (
                      <div
                        key={sysKey}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-800"
                      >
                        <SysIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="truncate">{info.name}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Desktop 2-Column Bento Access Row */}
          <div className="hidden md:grid md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Store className="w-4 h-4 text-indigo-600" />
                  Shop Access
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                  {formatList(profile.shopName).length} {formatList(profile.shopName).length === 1 ? 'Shop' : 'Shops'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="bg-amber-50/60 border border-amber-200/70 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-amber-700 font-semibold uppercase">Primary Shop</div>
                  <div className="font-bold text-slate-900 mt-0.5 truncate">
                    {profile.primaryShop || profile.shop_name || profile.assigned_shop || 'None'}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2">
                  <div className="text-[10px] text-slate-500 font-semibold uppercase">Access Shop</div>
                  <div className="font-bold text-slate-900 mt-0.5 truncate">
                    {Array.from(new Set(formatList(profile.shopAccess || profile.shopName))).length > 0 ? Array.from(new Set(formatList(profile.shopAccess || profile.shopName))).join(', ') : 'None'}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Authorized Systems
                </span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  {permissions.length} Systems
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {permissions.map((sysKey) => {
                  const info = getSystemInfo(sysKey);
                  const SysIcon = info.icon;
                  return (
                    <span
                      key={sysKey}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 text-slate-700 border border-slate-200/90"
                    >
                      <SysIcon className="w-3 h-3 text-slate-500" />
                      {info.name}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. Employee Overview (Inline) */}
          {profile?.employeeId ? (
            <EmployeeOverviewModal
              isOpen={true}
              inline={true}
              employee={overviewEmployee}
              initialMonth={overviewInitialMonth}
            />
          ) : (
            <p role="status">Attendance unavailable: no employee ID is linked to this profile.</p>
          )}

        </div>
      )}

      {/* Admin Add Tutorial Video Modal */}
      <AddTutorialVideoModal
        isOpen={isAddVideoModalOpen}
        onClose={() => {
          setIsAddVideoModalOpen(false);
          if (selectedSystem) fetchMainPageVideos(selectedSystem);
        }}
        targetSystem={selectedSystem}
        currentUser={profile}
      />

      {/* Profile Picture Upload Modal */}
      {isImageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 flex flex-col gap-5 relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900 font-extrabold text-base">
                <Camera className="w-5 h-5 text-amber-500" /> Update Profile Picture
              </div>
              <button onClick={closeImageModal} disabled={uploadingImage} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-3">
              <div className="w-32 h-32 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative group">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-slate-400">
                    <Upload className="w-8 h-8" />
                    <span className="text-[10px] font-bold uppercase">No Image Selected</span>
                  </div>
                )}
              </div>
            </div>

            {imageUploadError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" /> <span>{imageUploadError}</span>
              </div>
            )}

            {imageUploadSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> <span>Profile picture updated successfully!</span>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <input type="file" accept="image/*" onChange={handleFileChange} disabled={uploadingImage} className="file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-slate-900 file:text-amber-400 hover:file:bg-slate-800 text-xs text-slate-600 cursor-pointer border border-slate-200 rounded-xl p-1 bg-slate-50/50" />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button type="button" onClick={closeImageModal} disabled={uploadingImage} className="px-4 py-2 text-xs font-extrabold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer">
                Cancel
              </button>
              <button type="button" onClick={handleUploadImage} disabled={!selectedFile || uploadingImage} className="px-5 py-2.5 bg-slate-900 text-amber-400 font-extrabold text-xs rounded-xl shadow-md hover:bg-slate-800 active:scale-95 transition-all flex items-center gap-2 cursor-pointer">
                {uploadingImage ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" /> Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" /> Save Profile Picture
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
