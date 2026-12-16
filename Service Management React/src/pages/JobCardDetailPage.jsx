import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import api, { downloadBlob } from '../api/client';
import Layout from '../components/Layout';
import Modal from '../components/Modal';

function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

function nowTimeInString() {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dd = String(d.getDate()).padStart(2, '0');
  const mmm = months[d.getMonth()];
  const yy = String(d.getFullYear()).slice(-2);
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}-${mmm}-${yy} ${String(h).padStart(2, '0')}:${min} ${ampm}`;
}

export default function JobCardDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isCreate = !id;
  const isViewOnly = searchParams.get('view') === '1';

  const [jc, setJc] = useState(null);
  const [lookups, setLookups] = useState({
    trucks: [], approvedBookings: [], levels: [], labourTasks: [], mechanics: [],
    machines: [], storeLocations: [], supervisors: [], checklists: [], serviceTypeChecklists: [],
    serviceTypeTasks: [], previousJobs: [], items: [],
  });
  const [tab, setTab] = useState('tasks');
  const [tick, setTick] = useState(0);

  // Main Job Card form state (Create + Edit)
  const [form, setForm] = useState({
    service_booking_id: '', truck_no: '', vin_no: '', make_model: '', vehicle_type: 'Connected',
    level: 'PM-A', job_type: 'Preventive', time_in: nowTimeInString(), odometer_in: '',
    driver_name: '', bay: '', supervisor: 'Rajendra Kulkarni', remarks: '',
  });
  const [pmTracking, setPmTracking] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [partsKitRows, setPartsKitRows] = useState([]);
  const [partSelections, setPartSelections] = useState({}); // { key: { selected, new_qty, used_qty } }
  const [checklistMap, setChecklistMap] = useState({});
  const [qcMap, setQcMap] = useState({});

  // Modals
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [newTask, setNewTask] = useState({
    labour_task_id: '', labour_code: '', complaint_task: '', std_hrs: '1', skill_required: '',
    workshop_machine_id: '', lead_mechanic_id: '', lead_mechanic: '', helper_mechanic_id: '', helper_mechanic: '', status: 'Pending',
  });
  const [assignModal, setAssignModal] = useState(null);
  const [assignForm, setAssignForm] = useState({ lead_mechanic_id: '', helper_mechanic_id: '' });

  const [wdModal, setWdModal] = useState(null);
  const [wdForm, setWdForm] = useState({ work_done: '', odometer_out: '', remark: '' });
  const [wdFiles, setWdFiles] = useState([]);

  const [addPartsModalOpen, setAddPartsModalOpen] = useState(false);
  const [addPartsSearch, setAddPartsSearch] = useState('');
  const [addPartsSelected, setAddPartsSelected] = useState({});
  const [addPartsReason, setAddPartsReason] = useState('');

  const [quickStockModal, setQuickStockModal] = useState(null);
  const [quickStockForm, setQuickStockForm] = useState({ quantity: '1', reason: '' });

  const [returnModal, setReturnModal] = useState(null);
  const [returnForm, setReturnForm] = useState({ qty_returned: '', condition: '', new_qty: '', new_condition: '', used_qty: '', used_condition: '', remark: '' });

  const [jcPhotoFile, setJcPhotoFile] = useState(null);
  const [jcPhotoRemark, setJcPhotoRemark] = useState('');

  // Live timer ticker every second
  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(iv);
  }, []);

  const loadPartsKit = async (level, makeModel, jcId) => {
    try {
      const qs = new URLSearchParams();
      if (level) qs.append('level', level);
      if (makeModel) qs.append('make_model', makeModel);
      if (jcId) qs.append('job_card_id', jcId);
      const res = await api.get(`/admin/job-cards/parts-kit?${qs.toString()}`);
      setPartsKitRows(res.data.data || []);
    } catch { /* ignore */ }
  };

  const fetchPmCheck = async (truckNo, vinNo, odom, excludeId) => {
    if (!truckNo && !vinNo) return;
    try {
      const qs = new URLSearchParams();
      if (truckNo) qs.append('truck_no', truckNo);
      if (vinNo) qs.append('vin_no', vinNo);
      if (odom) qs.append('odometer', odom);
      if (excludeId) qs.append('exclude_id', excludeId);
      const r = await api.get(`/admin/job-cards/pm-tracking-check?${qs.toString()}`);
      setPmTracking(r.data);
    } catch { /* ignore */ }
  };

  const loadExisting = async () => {
    const res = await api.get(`/admin/job-cards/${id}`);
    const d = res.data;
    setJc(d);
    setForm({
      service_booking_id: d.service_booking_id || '',
      truck_no: d.truck_no || '',
      vin_no: d.vin_no || '',
      make_model: d.make_model || '',
      vehicle_type: d.vehicle_type || 'Connected',
      level: d.level || 'PM-A',
      job_type: d.job_type || 'Preventive',
      time_in: d.time_in || '',
      odometer_in: d.odometer_in ?? '',
      driver_name: d.driver_name || '',
      bay: d.bay || '',
      supervisor: d.supervisor || 'Rajendra Kulkarni',
      remarks: d.remarks || '',
    });
    setTasks(d.tasks || []);
    setPmTracking(d.pm_tracking || null);

    const cMap = {};
    (d.checklists || []).forEach((c) => {
      cMap[c.checklist_master_id] = (c.qc_status || '').toLowerCase();
    });
    setChecklistMap(cMap);

    const qMap = {};
    (d.qc_checklists || []).forEach((q) => {
      qMap[q.checklist_master_id] = (q.qc_status || '').toLowerCase();
    });
    setQcMap(qMap);

    // Build initial part selections from parts
    const ps = {};
    (d.parts || []).forEach((p) => {
      ps[p.id] = { selected: false, new_qty: p.qty || 1, used_qty: p.used_qty || 0 };
    });
    setPartSelections(ps);
  };

  useEffect(() => {
    api.get('/admin/job-cards/lookups').then((r) => {
      setLookups(r.data);
      if (isCreate) {
        const bookingParam = searchParams.get('booking_id');
        const bookings = r.data.approvedBookings || [];
        const defaultBay = r.data.storeLocations?.[0]?.store_location_name || '';
        const defaultLvl = r.data.levels?.[0]?.pm_code || 'PM-A';
        if (bookingParam) {
          const bk = bookings.find((b) => String(b.id) === String(bookingParam));
          if (bk) {
            selectApprovedBooking(bk, r.data, defaultBay);
            return;
          }
        }
        setForm((f) => ({ ...f, bay: defaultBay, level: defaultLvl }));
      }
    }).catch(() => {});

    if (!isCreate) {
      loadExisting();
    }
  }, [id]);

  const selectApprovedBooking = (bk, lkp = lookups, defaultBay = form.bay) => {
    const trk = (lkp.trucks || []).find((t) => t.reg_no === bk.truck_no);
    const jType = bk.service_type
      ? bk.service_type.charAt(0).toUpperCase() + bk.service_type.slice(1).toLowerCase()
      : 'Preventive';
    const lvl = bk.level || lkp.levels?.[0]?.pm_code || 'PM-A';
    setForm((f) => ({
      ...f,
      service_booking_id: String(bk.id),
      truck_no: bk.truck_no || '',
      vin_no: trk?.vin_no || '',
      make_model: bk.make_model || (trk ? `${trk.make || ''} ${trk.vehicle_model || ''}`.trim() : ''),
      vehicle_type: bk.vehicle_type || trk?.vehicle_type || 'Connected',
      odometer_in: bk.odometer || trk?.odometer_reading || '',
      level: lvl,
      job_type: jType,
      bay: defaultBay || f.bay,
    }));
    seedTasksAndKitForCreate(lvl, bk.make_model, lkp);
    fetchPmCheck(bk.truck_no, trk?.vin_no, bk.odometer);
  };

  const seedTasksAndKitForCreate = (lvlCode, makeModel, lkp = lookups) => {
    const mappedCodes = (lkp.serviceTypeTasks || [])
      .filter((st) => st.pm_code === lvlCode)
      .map((st) => st.labour_code);
    const seededTasks = (lkp.labourTasks || [])
      .filter((lt) => mappedCodes.includes(lt.labour_code))
      .map((lt, i) => ({
        temp_id: `tmp-${i}-${lt.id}`,
        labour_code: lt.labour_code,
        complaint_task: lt.task,
        std_hrs: lt.standard_hours || 1,
        status: 'Pending',
        lead_mechanic: '',
        helper_mechanic: '',
      }));
    setTasks(seededTasks);
    loadPartsKit(lvlCode, makeModel, null);
  };

  const handleTruckManualSelect = (regNo) => {
    const trk = lookups.trucks.find((t) => t.reg_no === regNo);
    const mm = trk ? `${trk.make || ''} ${trk.vehicle_model || ''}`.trim() : '';
    setForm((f) => ({
      ...f,
      truck_no: regNo,
      vin_no: trk?.vin_no || '',
      make_model: mm,
      vehicle_type: trk?.vehicle_type || 'Connected',
      odometer_in: trk?.odometer_reading || f.odometer_in,
    }));
    fetchPmCheck(regNo, trk?.vin_no, trk?.odometer_reading);
    if (isCreate) loadPartsKit(form.level, mm, null);
  };

  const isLocked = !isCreate && (isViewOnly || ['Completed', 'Closed', 'Rejected'].includes(jc?.status));

  // Checklist & QC derived counts
  const displayedChecklists = useMemo(() => {
    if (!isCreate && jc?.checklists?.length) return jc.checklists;
    const lvlIds = (lookups.serviceTypeChecklists || [])
      .filter((sc) => sc.pm_code === form.level)
      .map((sc) => sc.checklist_master_id);
    const nonQc = (lookups.checklists || []).filter((c) => c.checklist_code !== 'CHK-QC-FINAL' && !String(c.checklist_code).toLowerCase().includes('qc'));
    if (lvlIds.length > 0) return nonQc.filter((c) => lvlIds.includes(c.id));
    return nonQc;
  }, [isCreate, jc, lookups, form.level]);

  const checklistDoneCount = displayedChecklists.filter((c) => {
    const cid = c.checklist_master_id || c.id;
    return ['ok', 'notok', 'na'].includes(checklistMap[cid]);
  }).length;

  const allTasksDone = tasks.length > 0 && tasks.every((t) => t.status === 'Completed');
  const allChecklistDone = displayedChecklists.length > 0 && checklistDoneCount >= displayedChecklists.length;
  const qcUnlocked = !isCreate && allTasksDone && allChecklistDone;

  const displayedQc = jc?.qc_checklists || [];
  const qcDoneCount = displayedQc.filter((q) => ['ok', 'notok', 'na'].includes(qcMap[q.checklist_master_id])).length;
  const hasAnyQcNotOk = displayedQc.some((q) => qcMap[q.checklist_master_id] === 'notok');

  // Parts list: use jc.parts in edit mode (merged with kit display), or partsKitRows in create mode
  const displayParts = isCreate ? partsKitRows : (jc?.parts || []);

  // Save or Create Job Card (action_type = 'save' | 'hold')
  const handleSaveJobCard = async (actionType = 'save') => {
    try {
      if (!form.truck_no) {
        Swal.fire('Required', 'Please select a Truck / Approved Booking.', 'warning');
        return;
      }
      if (isCreate) {
        const res = await api.post('/admin/job-cards', {
          ...form,
          action_type: actionType,
          tasks,
          checklist: checklistMap,
          parts: partsKitRows.map((k) => ({ item_id: k.master_item_id || k.item_id, qty: k.qty })).filter((x) => x.item_id),
        });
        Swal.fire('Created', `Job Card ${res.data.job_card_no} saved.`, 'success');
        navigate(`/job-cards/${res.data.id}/edit`);
      } else {
        await api.put(`/admin/job-cards/${id}`, {
          ...form,
          action_type: actionType,
          tasks,
          checklist: checklistMap,
        });
        await loadExisting();
        Swal.fire('Saved', actionType === 'hold' ? 'Job Card put On Hold.' : 'Job Card updated successfully.', 'success');
      }
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Save failed', 'error');
    }
  };

  // Add Task Modal handlers
  const selectedMasterTask = lookups.labourTasks.find((lt) => String(lt.id) === String(newTask.labour_task_id));
  const availableMachines = selectedMasterTask?.machines || [];

  const submitAddTask = async (e) => {
    e.preventDefault();
    try {
      if (isCreate) {
        setTasks((prev) => [...prev, {
          temp_id: `tmp-${Date.now()}`,
          labour_code: newTask.labour_code,
          complaint_task: newTask.complaint_task,
          std_hrs: newTask.std_hrs,
          lead_mechanic_id: newTask.lead_mechanic_id,
          lead_mechanic: newTask.lead_mechanic,
          helper_mechanic_id: newTask.helper_mechanic_id,
          helper_mechanic: newTask.helper_mechanic,
          workshop_machine_id: newTask.workshop_machine_id || null,
          status: newTask.status,
        }]);
      } else {
        await api.post(`/admin/job-cards/${id}/tasks`, newTask);
        await loadExisting();
      }
      setAddTaskOpen(false);
      setNewTask({
        labour_task_id: '', labour_code: '', complaint_task: '', std_hrs: '1', skill_required: '',
        workshop_machine_id: '', lead_mechanic_id: '', lead_mechanic: '', helper_mechanic_id: '', helper_mechanic: '', status: 'Pending',
      });
    } catch (err) {
      Swal.fire('Error', err.response?.data?.message || 'Failed to add task', 'error');
    }
  };

  const taskAction = async (taskId, action) => {
    try {
      await api.post(`/admin/job-cards/${id}/tasks/${taskId}/${action}`);
      await loadExisting();
    } catch (err) {
      Swal.fire('Blocked', err.response?.data?.message || 'Action failed', 'warning');
    }
  };

  const deleteTask = async (t) => {
    if (isCreate) {
      setTasks((prev) => prev.filter((x) => x.temp_id !== t.temp_id));
      return;
    }
    await api.delete(`/admin/job-cards/${id}/tasks/${t.id}`);
    await loadExisting();
  };

  const saveAssignMech = async (e) => {
    e.preventDefault();
    const lead = lookups.mechanics.find((m) => String(m.id) === String(assignForm.lead_mechanic_id));
    const helper = lookups.mechanics.find((m) => String(m.id) === String(assignForm.helper_mechanic_id));
    if (isCreate) {
      setTasks((prev) => prev.map((t) => t.temp_id === assignModal.temp_id ? {
        ...t,
        lead_mechanic_id: assignForm.lead_mechanic_id,
        lead_mechanic: lead?.name || '',
        helper_mechanic_id: assignForm.helper_mechanic_id || null,
        helper_mechanic: helper?.name || '',
      } : t));
    } else {
      await api.put(`/admin/job-cards/${id}`, {
        tasks: [{
          ...assignModal,
          lead_mechanic_id: assignForm.lead_mechanic_id || null,
          lead_mechanic: lead?.name || '',
          helper_mechanic_id: assignForm.helper_mechanic_id || null,
          helper_mechanic: helper?.name || '',
        }],
      });
      await loadExisting();
    }
    setAssignModal(null);
  };

  const saveWorkDetail = async (e) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append('work_done', wdForm.work_done);
    if (wdForm.odometer_out !== '') fd.append('odometer_out', wdForm.odometer_out);
    fd.append('remark', wdForm.remark);
    wdFiles.forEach((f) => fd.append('attachments', f));
    await api.post(`/admin/job-cards/${id}/tasks/${wdModal.id}/work-detail`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setWdModal(null);
    setWdFiles([]);
    await loadExisting();
    Swal.fire('Saved', 'Work detail saved.', 'success');
  };

  // Issue Selected Parts (with New / Used qty split)
  const handleIssueSelectedParts = async () => {
    const selected = displayParts.filter((p) => partSelections[p.id]?.selected && p.status !== 'Issued');
    if (selected.length === 0) {
      Swal.fire('Select Parts', 'Tick at least one non-issued part to issue.', 'info');
      return;
    }
    const allocations = selected.map((p) => {
      const sel = partSelections[p.id] || {};
      const nq = Number(sel.new_qty ?? p.qty ?? 0);
      const uq = Number(sel.used_qty ?? 0);
      return { part_id: p.id, new_qty: nq, used_qty: uq };
    });
    try {
      await api.post(`/admin/job-cards/${id}/issue-parts`, { allocations });
      await loadExisting();
      Swal.fire('Issued', 'Selected parts issued and stock ledger updated.', 'success');
    } catch (err) {
      Swal.fire('Stock Error', err.response?.data?.message || 'Cannot issue parts', 'error');
    }
  };

  const submitAdditionalParts = async (e) => {
    e.preventDefault();
    const items = Object.entries(addPartsSelected)
      .filter(([, v]) => v.checked && Number(v.qty) > 0)
      .map(([itemId, v]) => ({ item_id: Number(itemId), quantity: Number(v.qty) }));
    if (items.length === 0) {
      Swal.fire('Select Items', 'Select at least one item and enter quantity.', 'info');
      return;
    }
    await api.post(`/admin/job-cards/${id}/additional-parts`, { items, reason: addPartsReason });
    setAddPartsModalOpen(false);
    setAddPartsSelected({});
    setAddPartsReason('');
    await loadExisting();
    Swal.fire('Requested', 'Additional parts added to Job Card.', 'success');
  };

  const submitQuickAddStock = async (e) => {
    e.preventDefault();
    const res = await api.post(`/admin/job-cards/${id}/quick-add-stock`, {
      item_id: quickStockModal.item_id,
      quantity: quickStockForm.quantity,
      reason: quickStockForm.reason,
    });
    setQuickStockModal(null);
    await loadExisting();
    Swal.fire('Stock Added', res.data.message, 'success');
  };

  const submitReturnPart = async (e) => {
    e.preventDefault();
    await api.post('/admin/part-returns', {
      source_type: 'job_card',
      source_id: id,
      part_id: returnModal.id,
      ...returnForm,
    });
    setReturnModal(null);
    await loadExisting();
    Swal.fire('Submitted', 'Return submitted for Store Keeper verification.', 'success');
  };

  const saveChecklistOnly = async (nextMap) => {
    setChecklistMap(nextMap);
    if (!isCreate) {
      await api.post(`/admin/job-cards/${id}/save-checklist`, { checklist: nextMap });
    }
  };

  const saveQcOnly = async (nextQc) => {
    setQcMap(nextQc);
    if (!isCreate) {
      const res = await api.post(`/admin/job-cards/${id}/quality-check`, { qc_status: nextQc });
      if (res.data.status === 'Completed') {
        Swal.fire('Completed', `All QC items verified! Job Card ${jc.job_card_no} is Completed.`, 'success');
      }
      await loadExisting();
    }
  };

  const handleUploadPhoto = async (e) => {
    e.preventDefault();
    if (!jcPhotoFile) return;
    const fd = new FormData();
    fd.append('file', jcPhotoFile);
    fd.append('remark', jcPhotoRemark);
    await api.post(`/admin/job-cards/${id}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    setJcPhotoFile(null);
    setJcPhotoRemark('');
    await loadExisting();
  };

  const prevJob = useMemo(() => {
    if (!isCreate) return jc?.previous_job;
    return (lookups.previousJobs || []).find((p) => p.truck_no === form.truck_no);
  }, [isCreate, jc, lookups.previousJobs, form.truck_no]);

  const filteredMasterItems = useMemo(() => {
    const q = addPartsSearch.trim().toLowerCase();
    return (lookups.items || []).filter((it) =>
      !q || String(it.item_name).toLowerCase().includes(q) || String(it.oem_part_no || '').toLowerCase().includes(q)
    );
  }, [lookups.items, addPartsSearch]);

  if (!isCreate && !jc) {
    return <Layout title="Job Card" category="Workshop"><div className="p-5 text-center">Loading Job Card...</div></Layout>;
  }

  return (
    <Layout title={isCreate ? 'Create Job Card' : `${isViewOnly ? 'View' : 'Edit'} Job Card ${jc?.job_card_no || ''}`} category="Workshop">
      {/* Top Action Header */}
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <Link to="/job-cards" className="btn btn-sm btn-secondary"><i className="fa-solid fa-arrow-left me-1" /> Back</Link>
          {!isCreate && <span className="jc-badge fs-6">{jc.job_card_no}</span>}
          {!isCreate && <span className="sm-badge sm-badge-info">{jc.status}</span>}
        </div>
        {!isCreate && (
          <div className="d-flex gap-2">
            {isViewOnly && !['Completed', 'Closed', 'Rejected'].includes(jc.status) && (
              <Link to={`/job-cards/${id}/edit`} className="btn btn-sm btn-primary">Switch to Edit Mode</Link>
            )}
            <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => downloadBlob(`/admin/job-cards/${id}/download-bill`, `job-card-${jc.job_card_no}.pdf`)}>
              <i className="fa-solid fa-file-pdf me-1" /> Download Bill (PDF)
            </button>
          </div>
        )}
      </div>

      {/* QC Requested Banner */}
      {!isCreate && jc.status === 'QC Requested' && !isLocked && (
        <div className="alert alert-warning d-flex justify-content-between align-items-center mb-3">
          <div><strong>QC Request Sent by Mechanic:</strong> Verify all Quality Check points under the <strong>QC</strong> tab.</div>
          <button type="button" className="btn btn-sm btn-warning fw-bold" onClick={() => setTab('qc')}>Go to QC Tab &rarr;</button>
        </div>
      )}

      {/* Completed / Locked Summary View Card */}
      {!isCreate && jc.status === 'Completed' && (
        <div className="sm-card p-3 mb-3 border-success">
          <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
            <div><h6 className="fw-bold mb-0">Job Completion Details</h6><small className="text-muted">Final details recorded on completion</small></div>
            <span className="badge bg-success-subtle text-success px-3 py-2 rounded-pill">Completed</span>
          </div>
          <div className="row g-3">
            <div className="col-md-3"><div className="text-muted small">Task Progress</div><div className="fw-bold">{jc.completion_summary?.tasks_done ?? 0} / {jc.completion_summary?.tasks_total ?? 0}</div></div>
            <div className="col-md-3"><div className="text-muted small">Completed / Booked Hrs</div><div className="fw-bold">{jc.completion_summary?.completed_hours ?? 0} / {jc.completion_summary?.booked_hours ?? 0} hrs</div></div>
            <div className="col-md-3"><div className="text-muted small">Checklist</div><div className="fw-bold">{jc.completion_summary?.checklist_done ?? 0} / {jc.completion_summary?.checklist_total ?? 0}</div></div>
            <div className="col-md-3"><div className="text-muted small">Odometer Out / In</div><div className="fw-bold">{jc.odometer_out || '-'} / {jc.odometer_in || '-'} km</div></div>
          </div>
        </div>
      )}

      {/* Main Details + Right Sidebar Grid */}
      <div className="row g-3 mb-4">
        <div className="col-xl-9 col-lg-8">
          <div className="sm-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center border-bottom pb-2 mb-3">
              <h6 className="fw-bold mb-0">Job Card Details</h6>
              <small className="text-muted">(fields marked <span className="text-danger">*</span> are mandatory)</small>
            </div>

            {/* Row 1 */}
            <div className="row g-3 mb-3">
              {!isCreate && (
                <div className="col-md-3">
                  <label className="form-label small fw-semibold">Job Card No</label>
                  <input className="form-control bg-light" value={jc.job_card_no} readOnly />
                </div>
              )}
              <div className={isCreate ? 'col-md-4' : 'col-md-3'}>
                <label className="form-label small fw-semibold">{isCreate ? 'Approved Booking / Truck *' : 'Truck No *'}</label>
                {isCreate ? (
                  lookups.approvedBookings.length > 0 ? (
                    <select
                      className="form-select"
                      value={form.service_booking_id}
                      onChange={(e) => {
                        const bk = lookups.approvedBookings.find((b) => String(b.id) === e.target.value);
                        if (bk) selectApprovedBooking(bk);
                      }}
                    >
                      <option value="">-- Select Approved Booking --</option>
                      {lookups.approvedBookings.map((b) => (
                        <option key={b.id} value={b.id}>{b.truck_no} ({b.level} · {b.make_model})</option>
                      ))}
                    </select>
                  ) : (
                    <select className="form-select" value={form.truck_no} onChange={(e) => handleTruckManualSelect(e.target.value)}>
                      <option value="">-- Select Vehicle (No pending booking) --</option>
                      {lookups.trucks.map((t) => <option key={t.reg_no} value={t.reg_no}>{t.reg_no} ({t.make} {t.vehicle_model})</option>)}
                    </select>
                  )
                ) : (
                  <input className="form-control bg-light" value={form.truck_no} readOnly />
                )}
              </div>
              <div className={isCreate ? 'col-md-4' : 'col-md-3'}>
                <label className="form-label small fw-semibold">Make / Model</label>
                <input className="form-control bg-light" value={form.make_model || '-'} readOnly />
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Status</label>
                <div className="pt-1"><span className="badge bg-primary-subtle text-primary py-2 px-3 rounded-pill">{isCreate ? 'New' : jc.status}</span></div>
              </div>
            </div>

            {/* Row 2 */}
            <div className="row g-3 mb-3">
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Time In *</label>
                <input className="form-control" value={form.time_in} disabled={isLocked} onChange={(e) => setForm({ ...form, time_in: e.target.value })} />
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Odometer In (km) *</label>
                <input type="number" className="form-control" value={form.odometer_in} disabled={isLocked} onChange={(e) => setForm({ ...form, odometer_in: e.target.value })} />
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Job Type *</label>
                <div className="d-flex flex-wrap gap-2 pt-1">
                  {['Preventive', 'Breakdown', 'Tyre', 'Accident'].map((jt) => (
                    <div key={jt} className="form-check form-check-inline m-0">
                      <input className="form-check-input" type="radio" id={`jt-${jt}`} checked={form.job_type === jt} disabled={!isCreate || isLocked} onChange={() => setForm({ ...form, job_type: jt })} />
                      <label className="form-check-label small" htmlFor={`jt-${jt}`}>{jt}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="col-md-3">
                <label className="form-label small fw-semibold">Service Level *</label>
                <select
                  className="form-select"
                  value={form.level}
                  disabled={isLocked}
                  onChange={(e) => {
                    const lvl = e.target.value;
                    setForm({ ...form, level: lvl });
                    if (isCreate) seedTasksAndKitForCreate(lvl, form.make_model);
                  }}
                >
                  {lookups.levels.map((l) => (
                    <option key={l.id} value={l.pm_code}>{l.pm_code} · {l.pm_name} ({Number(l.every_km || 0).toLocaleString()} km)</option>
                  ))}
                </select>
              </div>
            </div>

            {/* PM Service Tracking Banner */}
            <div className="p-3 rounded-3 mb-3 border" style={{ background: '#f8fafc', borderLeft: '4px solid #0d6efd' }}>
              <div className="d-flex flex-wrap gap-4 align-items-center">
                <div><span className="small text-muted d-block">Vehicle</span><strong>{form.truck_no || '-'}</strong> <small className="text-muted ms-1">VIN: {pmTracking?.vin_no || form.vin_no || '-'}</small></div>
                <div><span className="small text-muted d-block">Completed</span><strong>{pmTracking?.completed_services_count ?? 0}</strong></div>
                <div><span className="small text-muted d-block">Current Service</span><strong>{pmTracking?.current_service_ordinal || '1st'}</strong></div>
                <div><span className="small text-muted d-block">Due PM</span><span className="badge bg-primary">{pmTracking?.due_pm || form.level}</span></div>
                <div><span className="small text-muted d-block">Odometer (info)</span><strong>{Number(pmTracking?.effective_odometer || form.odometer_in || 0).toLocaleString()} km</strong></div>
              </div>
              {pmTracking?.has_pending_warning && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center mt-2 mb-0 py-2">
                  <span className="small fw-bold">{pmTracking.warning_message}</span>
                  <div className="d-flex gap-2">
                    <button type="button" className="btn btn-xs btn-primary" onClick={() => setForm({ ...form, level: pmTracking.pending_pm })}>Do {pmTracking.pending_pm} Now</button>
                    <button type="button" className="btn btn-xs btn-outline-secondary" onClick={async () => { await api.post('/admin/job-cards/pm-dismiss-warning', { truck_no: form.truck_no }); setPmTracking({ ...pmTracking, has_pending_warning: false }); }}>Remove Warning</button>
                  </div>
                </div>
              )}
            </div>

            {/* Row 3 */}
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-semibold">Driver Name</label>
                <input className="form-control" value={form.driver_name} disabled={isLocked} onChange={(e) => setForm({ ...form, driver_name: e.target.value })} placeholder="e.g. Balu Jadhav · 98221 45310" />
              </div>
              <div className="col-md-2">
                <label className="form-label small fw-semibold">Source</label>
                <input className="form-control bg-light" value="Book Service (approved)" readOnly />
              </div>
              <div className="col-md-2">
                <label className="form-label small fw-semibold">Bay / Location *</label>
                <select className="form-select" value={form.bay} disabled={isLocked} onChange={(e) => setForm({ ...form, bay: e.target.value })}>
                  <option value="">-- Bay --</option>
                  {lookups.storeLocations.map((s) => <option key={s.id} value={s.store_location_name}>{s.store_location_name}</option>)}
                </select>
              </div>
              <div className="col-md-2">
                <label className="form-label small fw-semibold">Supervisor *</label>
                <select className="form-select" value={form.supervisor} disabled={isLocked} onChange={(e) => setForm({ ...form, supervisor: e.target.value })}>
                  {(lookups.supervisors.length ? lookups.supervisors : ['Rajendra Kulkarni', 'Sunil Shinde', 'Amit Deshmukh']).map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right Glance + Activity Cards */}
        <div className="col-xl-3 col-lg-4 d-flex flex-column gap-3">
          <div className="sm-card p-3">
            <h6 className="fw-bold mb-2">Truck at a glance</h6>
            <div className="truck-plate mb-2">{form.truck_no || '-'}</div>
            <div className="small">
              <span className="text-muted d-block">Previous job</span>
              {prevJob ? `${prevJob.time_in} · ${prevJob.job_type} (${prevJob.status})` : 'No previous job cards for this truck.'}
            </div>
          </div>
          <div className="sm-card p-3 flex-fill" style={{ maxHeight: 220, overflowY: 'auto' }}>
            <h6 className="fw-bold mb-2">Activity</h6>
            <ul className="activity-timeline mb-0">
              {(jc?.timelines || []).length === 0 ? <li className="text-muted">No activity yet.</li> : jc.timelines.map((tl) => (
                <li key={tl.id}><div className="fw-semibold small">{tl.logged_at}</div><div>{tl.event_text}</div></li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 7-Tab Operational Card */}
      <div className="sm-card mb-4">
        <div className="px-3 pt-2 border-bottom d-flex justify-content-between align-items-center flex-wrap gap-2">
          <ul className="nav nav-tabs border-0">
            {[
              { k: 'tasks', label: `Tasks & mechanics (${tasks.length})` },
              { k: 'parts', label: `Parts (${displayParts.length})` },
              { k: 'checklist', label: `Checklist (${checklistDoneCount}/${displayedChecklists.length})` },
              { k: 'qc', label: `QC (${qcDoneCount}/${displayedQc.length})${!qcUnlocked && !isLocked ? ' 🔒' : ''}` },
              { k: 'attachments', label: `Attachments & Photos (${jc?.attachments?.length || 0})` },
              { k: 'timeline', label: `Timeline (${jc?.timelines?.length || 0})` },
              ...(!isCreate ? [{ k: 'summary', label: 'Summary' }] : []),
            ].map((t) => (
              <li key={t.k} className="nav-item">
                <button type="button" className={`nav-link ${tab === t.k ? 'active fw-bold' : ''}`} onClick={() => setTab(t.k)}>{t.label}</button>
              </li>
            ))}
          </ul>
          {!isLocked && tab === 'tasks' && (
            <button type="button" className="btn btn-sm btn-primary mb-2" onClick={() => setAddTaskOpen(true)}>+ Add Task</button>
          )}
        </div>

        <div className="p-3">
          {/* TAB 1: TASKS & MECHANICS */}
          {tab === 'tasks' && (
            <>
              {hasAnyQcNotOk && <div className="alert alert-danger py-2 small"><strong>QC Inspection Rejected / Not OK:</strong> Corrective tasks can be added below.</div>}
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr><th>#</th><th>Complaint / Task</th><th>Labour Code</th><th className="text-end">Std Hrs</th><th>Mechanics</th><th className="text-end">Actual Hrs</th><th className="text-center">Status</th><th className="text-center">Action</th><th className="text-center">Work Detail</th></tr>
                  </thead>
                  <tbody>
                    {tasks.length === 0 ? (
                      <tr><td colSpan={9} className="text-center py-4 text-muted">No tasks added yet. Click "+ Add Task".</td></tr>
                    ) : tasks.map((t, idx) => {
                      const isRunning = t.status === 'In Progress' && t.started_at && !t.ended_at;
                      const priorSec = Math.round(Number(t.actual_hrs || 0) * 3600);
                      const runAge = isRunning ? Math.max(0, Math.floor((Date.now() - new Date(t.started_at).getTime()) / 1000)) : 0;
                      const totalSec = priorSec + runAge;
                      return (
                        <tr key={t.id || t.temp_id || idx} data-tick={tick}>
                          <td>{idx + 1}</td>
                          <td>
                            <strong>{t.complaint_task}</strong>
                            {t.is_additional ? <span className="badge bg-warning text-dark ms-1">Additional Task</span> : null}
                            {t.machine_code && <div className="small text-muted">{t.machine_code} - {t.machine_name}</div>}
                          </td>
                          <td className="font-monospace text-muted">{t.labour_code || '-'}</td>
                          <td className="text-end">{Number(t.std_hrs || 0).toFixed(1)}</td>
                          <td>
                            {t.lead_mechanic ? (
                              <div>
                                <strong>{t.lead_mechanic}</strong> <span className="badge bg-primary">Lead</span>
                                {t.helper_mechanic ? <div className="small text-muted">{t.helper_mechanic} (Helper)</div> : !isLocked && (
                                  <div><button type="button" className="btn btn-link btn-sm p-0" onClick={() => { setAssignModal(t); setAssignForm({ lead_mechanic_id: t.lead_mechanic_id || '', helper_mechanic_id: '' }); }}>+ Add helper</button></div>
                                )}
                              </div>
                            ) : !isLocked ? (
                              <button type="button" className="btn btn-link btn-sm p-0" onClick={() => { setAssignModal(t); setAssignForm({ lead_mechanic_id: '', helper_mechanic_id: '' }); }}>Assign mechanic...</button>
                            ) : '-'}
                          </td>
                          <td className="text-end fw-semibold">{totalSec > 0 || isRunning ? formatTimer(totalSec) : '-'}</td>
                          <td className="text-center"><span className="sm-badge sm-badge-info">{t.status || 'Pending'}</span></td>
                          <td className="text-center">
                            {!isCreate && !isLocked && (
                              <div className="d-flex justify-content-center gap-1">
                                {t.status !== 'In Progress' && t.status !== 'Completed' && (
                                  <button type="button" className="btn btn-xs btn-outline-success" title="Start Timer" onClick={() => taskAction(t.id, 'start')}><i className="fa-solid fa-play" /></button>
                                )}
                                {t.status === 'In Progress' && (
                                  <>
                                    <button type="button" className="btn btn-xs btn-outline-warning" title="Pause" onClick={() => taskAction(t.id, 'stop')}><i className="fa-solid fa-pause" /></button>
                                    <button type="button" className="btn btn-xs btn-outline-danger" title="Complete Task" onClick={() => taskAction(t.id, 'end')}><i className="fa-solid fa-stop" /></button>
                                  </>
                                )}
                                {!['In Progress', 'Completed'].includes(t.status) && (
                                  <button type="button" className="btn btn-xs btn-outline-danger" title="Delete Task" onClick={() => deleteTask(t)}><i className="fa-solid fa-trash" /></button>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="text-center">
                            {!isCreate && (
                              <button type="button" className="btn btn-xs btn-outline-secondary" onClick={() => { setWdModal(t); setWdForm({ work_done: t.work_detail?.work_done || '', odometer_out: t.work_detail?.odometer_out || '', remark: t.work_detail?.remark || '' }); }}>
                                {t.work_detail ? 'Edit Detail' : 'Work Detail'}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {allTasksDone && !isLocked && (
                <div className="alert alert-success d-flex justify-content-between align-items-center mt-3 mb-0">
                  <div><strong>All Tasks Completed!</strong> Proceed to Checklist inspection.</div>
                  <button type="button" className="btn btn-sm btn-success" onClick={() => setTab('checklist')}>Send to Checklist &rarr;</button>
                </div>
              )}
            </>
          )}

          {/* TAB 2: PARTS */}
          {tab === 'parts' && (
            <>
              {!isCreate && !isLocked && (
                <div className="d-flex justify-content-end gap-2 mb-3">
                  <button type="button" className="btn btn-sm btn-outline-success" onClick={() => setAddPartsModalOpen(true)}>+ Request Additional Parts</button>
                  <button type="button" className="btn btn-sm btn-navy" onClick={handleIssueSelectedParts}>Issue Selected Parts</button>
                </div>
              )}
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light">
                    <tr>
                      {!isCreate && <th>Sel</th>}
                      <th>Item</th><th>OEM Part No</th><th className="text-end">Req Qty</th><th className="text-end">New Stock</th><th className="text-end">Used Stock</th>
                      {!isCreate && <th>Use (New / Used)</th>}
                      <th className="text-end">Sale Value</th><th>Status</th>
                      {!isCreate && <th>Action</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {displayParts.length === 0 ? (
                      <tr><td colSpan={10} className="text-center py-4 text-muted">No parts configured or requested yet.</td></tr>
                    ) : displayParts.map((p, idx) => {
                      const sel = partSelections[p.id] || { selected: false, new_qty: p.qty, used_qty: 0 };
                      const isIssued = p.status === 'Issued';
                      return (
                        <tr key={p.id || idx}>
                          {!isCreate && (
                            <td>
                              {!isIssued && (
                                <input type="checkbox" className="form-check-input" checked={sel.selected} onChange={(e) => setPartSelections({ ...partSelections, [p.id]: { ...sel, selected: e.target.checked } })} />
                              )}
                            </td>
                          )}
                          <td>
                            <strong>{p.item_name}</strong>
                            {p.is_additional && <span className="badge bg-info-subtle text-info ms-1">Additional</span>}
                          </td>
                          <td>{p.oem_part_no || '-'}</td>
                          <td className="text-end">{p.qty} {p.uom}</td>
                          <td className="text-end">
                            <span>{p.in_stock ?? 0}</span>
                            {!isCreate && !isLocked && p.item_id && (
                              <button type="button" className="btn btn-link btn-sm p-0 ms-2" title="Quick Add Stock" onClick={() => { setQuickStockModal(p); setQuickStockForm({ quantity: '1', reason: '' }); }}>+Stock</button>
                            )}
                          </td>
                          <td className="text-end">{p.used_in_stock ?? p.used_stock ?? 0}</td>
                          {!isCreate && (
                            <td>
                              {!isIssued ? (
                                <div className="d-flex gap-1" style={{ width: 150 }}>
                                  <input type="number" min="0" step="0.01" className="form-control form-control-sm" placeholder="New" value={sel.new_qty} onChange={(e) => setPartSelections({ ...partSelections, [p.id]: { ...sel, new_qty: e.target.value } })} />
                                  <input type="number" min="0" step="0.01" className="form-control form-control-sm" placeholder="Used" value={sel.used_qty} onChange={(e) => setPartSelections({ ...partSelections, [p.id]: { ...sel, used_qty: e.target.value } })} />
                                </div>
                              ) : (
                                <small className="text-muted">{Number(p.used_qty || 0) > 0 ? `Used: ${p.used_qty}` : 'New'}</small>
                              )}
                            </td>
                          )}
                          <td className="text-end">₹{Number(p.sale_value || 0).toFixed(2)}</td>
                          <td><span className={`sm-badge ${isIssued ? 'sm-badge-ok' : 'sm-badge-warn'}`}>{p.status || 'Pending'}</span></td>
                          {!isCreate && (
                            <td>
                              {isIssued && !isLocked && Number(p.returnable_quantity ?? p.qty) > 0 && (
                                <button type="button" className="btn btn-xs btn-outline-warning" onClick={() => { setReturnModal(p); setReturnForm({ qty_returned: String(p.returnable_quantity ?? p.qty), condition: 'Sealed', new_qty: '', new_condition: 'Sealed', used_qty: '', used_condition: 'Opened-Usable', remark: '' }); }}>Return Unused</button>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TAB 3: CHECKLIST */}
          {tab === 'checklist' && (
            <>
              <div className="alert alert-light border d-flex justify-content-between align-items-center mb-3">
                <small className="text-muted">Inspect every checklist item (OK, Not OK, or N/A). Once all tasks and checklist items are done, Quality Check unlocks.</small>
                <span className="badge bg-secondary rounded-pill px-3 py-2">{checklistDoneCount}/{displayedChecklists.length} Inspected</span>
              </div>
              <div className="table-responsive">
                <table className="table table-hover align-middle">
                  <thead className="table-light"><tr><th>#</th><th>Group</th><th>Check Point</th><th>Method</th><th>Standard / Spec</th><th className="text-center">Status</th></tr></thead>
                  <tbody>
                    {displayedChecklists.map((pt, idx) => {
                      const cid = pt.checklist_master_id || pt.id;
                      const st = checklistMap[cid] || '';
                      return (
                        <tr key={cid}>
                          <td>{idx + 1}</td><td>{pt.group}</td><td className="fw-semibold">{pt.check_point}</td><td>{pt.method || '-'}</td><td>{pt.standard_spec || '-'}</td>
                          <td className="text-center">
                            <div className="status-mark-group">
                              {[{ v: 'ok', c: 'is-ok', l: 'OK', i: 'fa-check' }, { v: 'notok', c: 'is-notok', l: 'Not OK', i: 'fa-xmark' }, { v: 'na', c: 'is-na', l: 'N/A', i: 'fa-minus' }].map((o) => (
                                <div key={o.v} className={`status-mark-option ${o.c}`}>
                                  <span className={`status-mark-label ${st === o.v ? 'active' : ''}`}>{o.l}</span>
                                  <button type="button" disabled={isLocked} className={`status-mark-btn ${st === o.v ? 'active' : ''}`} onClick={() => saveChecklistOnly({ ...checklistMap, [cid]: o.v })}><i className={`fa-solid ${o.i}`} /></button>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {allChecklistDone && (
                <div className="alert alert-success d-flex justify-content-between align-items-center mt-3 mb-0">
                  <div><strong>Checklist Inspection Completed!</strong> Proceed to Quality Check (QC).</div>
                  <button type="button" className="btn btn-sm btn-primary" onClick={() => setTab('qc')}>Send to QC &rarr;</button>
                </div>
              )}
            </>
          )}

          {/* TAB 4: QUALITY CHECK (QC) */}
          {tab === 'qc' && (
            <>
              {!qcUnlocked && !isLocked && (
                <div className="alert alert-warning d-flex justify-content-between align-items-center">
                  <div><strong>Quality Check (QC) is Locked:</strong> Complete all tasks ({jc?.completion_summary?.tasks_done}/{tasks.length}) and inspect all checklist points ({checklistDoneCount}/{displayedChecklists.length}) first.</div>
                  <button type="button" className="btn btn-sm btn-warning" onClick={() => setTab('checklist')}>Go to Checklist &rarr;</button>
                </div>
              )}
              <div className="table-responsive" style={{ opacity: qcUnlocked || isLocked ? 1 : 0.5, pointerEvents: qcUnlocked && !isLocked ? 'auto' : 'none' }}>
                <table className="table table-hover align-middle">
                  <thead className="table-light"><tr><th>#</th><th>Group</th><th>Check Point</th><th>Method</th><th>Standard / Spec</th><th className="text-center">Status</th></tr></thead>
                  <tbody>
                    {displayedQc.map((pt, idx) => {
                      const st = qcMap[pt.checklist_master_id] || '';
                      return (
                        <tr key={pt.checklist_master_id}>
                          <td>{idx + 1}</td><td>{pt.group}</td><td className="fw-semibold">{pt.check_point}</td><td>{pt.method || '-'}</td><td>{pt.standard_spec || '-'}</td>
                          <td className="text-center">
                            <div className="status-mark-group">
                              {[{ v: 'ok', c: 'is-ok', l: 'OK', i: 'fa-check' }, { v: 'notok', c: 'is-notok', l: 'Not OK', i: 'fa-xmark' }, { v: 'na', c: 'is-na', l: 'N/A', i: 'fa-minus' }].map((o) => (
                                <div key={o.v} className={`status-mark-option ${o.c}`}>
                                  <span className={`status-mark-label ${st === o.v ? 'active' : ''}`}>{o.l}</span>
                                  <button type="button" disabled={!qcUnlocked || isLocked} className={`status-mark-btn ${st === o.v ? 'active' : ''}`} onClick={() => saveQcOnly({ ...qcMap, [pt.checklist_master_id]: o.v })}><i className={`fa-solid ${o.i}`} /></button>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* TAB 5: ATTACHMENTS & PHOTOS */}
          {tab === 'attachments' && (
            <>
              {!isCreate && !isLocked && (
                <form onSubmit={handleUploadPhoto} className="row g-2 mb-3 p-3 bg-light rounded border align-items-end">
                  <div className="col-md-5"><label className="form-label small fw-semibold">Upload Photo / Image *</label><input type="file" accept="image/*" className="form-control form-control-sm" onChange={(e) => setJcPhotoFile(e.target.files?.[0] || null)} required /></div>
                  <div className="col-md-5"><label className="form-label small fw-semibold">Remark</label><input className="form-control form-control-sm" value={jcPhotoRemark} onChange={(e) => setJcPhotoRemark(e.target.value)} placeholder="Optional photo remark" /></div>
                  <div className="col-md-2"><button type="submit" className="btn btn-sm btn-primary w-100">Upload</button></div>
                </form>
              )}
              <div className="row g-3">
                {(jc?.attachments || []).length === 0 ? <div className="text-muted text-center py-4">No photos uploaded yet.</div> : jc.attachments.map((a) => (
                  <div key={a.id} className="col-md-3">
                    <div className="border rounded p-2 h-100 d-flex flex-column justify-content-between">
                      <div>
                        <div className="fw-semibold small text-truncate">{a.original_name}</div>
                        <small className="text-muted">{a.remark || '-'}</small>
                      </div>
                      {!isLocked && (
                        <button type="button" className="btn btn-xs btn-outline-danger mt-2" onClick={async () => { await api.delete(`/admin/job-cards/${id}/attachments/${a.id}`); await loadExisting(); }}>Delete</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* TAB 6: TIMELINE */}
          {tab === 'timeline' && (
            <table className="table table-sm align-middle">
              <thead className="table-light"><tr><th>Time</th><th>Event</th></tr></thead>
              <tbody>{(jc?.timelines || []).map((tl) => <tr key={tl.id}><td className="fw-semibold">{tl.logged_at}</td><td>{tl.event_text}</td></tr>)}</tbody>
            </table>
          )}

          {/* TAB 7: P&L SUMMARY */}
          {tab === 'summary' && !isCreate && (
            <div className="row g-3">
              <div className="col-md-6">
                <div className="p-3 border rounded bg-light">
                  <h6 className="fw-bold mb-3">Parts Billing &amp; Profit</h6>
                  <div className="d-flex justify-content-between mb-1"><span>Parts Cost</span><strong>₹{jc.totals?.parts_cost || '0.00'}</strong></div>
                  <div className="d-flex justify-content-between mb-1"><span>Parts Sale (Ex-GST)</span><strong>₹{jc.totals?.parts_subtotal || '0.00'}</strong></div>
                  <div className="d-flex justify-content-between mb-1"><span>Parts GST</span><strong>₹{jc.totals?.parts_gst || '0.00'}</strong></div>
                  <div className="d-flex justify-content-between border-top pt-2"><span>Parts Profit</span><strong className="text-success">₹{jc.totals?.parts_profit || '0.00'}</strong></div>
                </div>
              </div>
              <div className="col-md-6">
                <div className="p-3 border rounded bg-light">
                  <h6 className="fw-bold mb-3">Labour &amp; Mechanic Share</h6>
                  <div className="d-flex justify-content-between mb-1"><span>Total Task Amount</span><strong>₹{jc.totals?.labour_total || '0.00'}</strong></div>
                  <div className="d-flex justify-content-between mb-1"><span>Mechanic Payout ({jc.company_share_pct?.mechanic}% / Lead {jc.company_share_pct?.lead}% / Helper {jc.company_share_pct?.helper}%)</span><strong>₹{jc.totals?.labour_payout || '0.00'}</strong></div>
                  <div className="d-flex justify-content-between border-top pt-2"><span>Net Task Income</span><strong className="text-success">₹{jc.totals?.net_task_income || '0.00'}</strong></div>
                </div>
              </div>
              <div className="col-12">
                <div className="p-3 border rounded d-flex justify-content-between align-items-center bg-white shadow-sm">
                  <div><div className="text-muted small">Customer Grand Total (incl. GST)</div><div className="fs-4 fw-bold">₹{jc.totals?.grand_total || '0.00'}</div></div>
                  <div className="text-end"><div className="text-muted small">JC Net Profit</div><div className={`fs-4 fw-bold ${Number(jc.totals?.jc_profit || 0) >= 0 ? 'text-success' : 'text-danger'}`}>₹{jc.totals?.jc_profit || '0.00'}</div></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Save / Put on Hold Toolbar */}
      {!isLocked && (
        <div className="sm-card p-3 d-flex justify-content-end gap-2">
          <button type="button" className="btn btn-warning fw-semibold" onClick={() => handleSaveJobCard('hold')}>Put on Hold</button>
          <button type="button" className="btn btn-primary fw-semibold" onClick={() => handleSaveJobCard('save')}>Save Job Card</button>
        </div>
      )}

      {/* Modal: Add Task from Labour Task Master */}
      <Modal open={addTaskOpen} title="Add New Task (from Labour Task Master)" onClose={() => setAddTaskOpen(false)}>
        <form onSubmit={submitAddTask}>
          <div className="mb-3">
            <label className="form-label small fw-bold">Select Task from Master *</label>
            <select
              className="form-select"
              value={newTask.labour_task_id}
              onChange={(e) => {
                const lt = lookups.labourTasks.find((x) => String(x.id) === e.target.value);
                setNewTask({
                  ...newTask,
                  labour_task_id: e.target.value,
                  labour_code: lt?.labour_code || '',
                  complaint_task: lt?.task || '',
                  std_hrs: lt?.standard_hours || '1',
                  skill_required: lt?.skill_required || '',
                  workshop_machine_id: '',
                });
              }}
            >
              <option value="">-- Custom / Select from Labour Task Master --</option>
              {lookups.labourTasks.map((lt) => <option key={lt.id} value={lt.id}>[{lt.labour_code}] {lt.task} · Std: {lt.standard_hours} hrs</option>)}
            </select>
          </div>
          {availableMachines.length > 0 && (
            <div className="mb-3">
              <label className="form-label small fw-bold">Linked Workshop Machine</label>
              <select className="form-select" value={newTask.workshop_machine_id} onChange={(e) => setNewTask({ ...newTask, workshop_machine_id: e.target.value })}>
                <option value="">-- No workshop machine --</option>
                {availableMachines.map((m) => <option key={m.id} value={m.id}>{m.asset_code} - {m.machine_tool} ({m.condition})</option>)}
              </select>
            </div>
          )}
          <div className="row g-3 mb-3">
            <div className="col-md-8"><label className="form-label small fw-bold">Task / Complaint Description *</label><input className="form-control" value={newTask.complaint_task} onChange={(e) => setNewTask({ ...newTask, complaint_task: e.target.value })} required /></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Labour Code</label><input className="form-control bg-light" value={newTask.labour_code} readOnly /></div>
            <div className="col-md-4"><label className="form-label small fw-bold">Std Hours *</label><input type="number" step="0.1" className="form-control" value={newTask.std_hrs} onChange={(e) => setNewTask({ ...newTask, std_hrs: e.target.value })} required /></div>
            <div className="col-md-4">
              <label className="form-label small fw-bold">Lead Mechanic *</label>
              <select className="form-select" value={newTask.lead_mechanic_id} onChange={(e) => { const m = lookups.mechanics.find((x) => String(x.id) === e.target.value); setNewTask({ ...newTask, lead_mechanic_id: e.target.value, lead_mechanic: m?.name || '' }); }} required>
                <option value="">-- Select Lead --</option>
                {lookups.mechanics.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.primary_skill})</option>)}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label small fw-bold">Helper Mechanic</label>
              <select className="form-select" value={newTask.helper_mechanic_id} onChange={(e) => { const m = lookups.mechanics.find((x) => String(x.id) === e.target.value); setNewTask({ ...newTask, helper_mechanic_id: e.target.value, helper_mechanic: m?.name || '' }); }}>
                <option value="">-- None --</option>
                {lookups.mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2">
            <button type="button" className="btn btn-secondary" onClick={() => setAddTaskOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Add Task to Job Card</button>
          </div>
        </form>
      </Modal>

      {/* Modal: Quick Assign Mechanic */}
      <Modal open={Boolean(assignModal)} title="Assign Mechanic" onClose={() => setAssignModal(null)}>
        <form onSubmit={saveAssignMech}>
          <div className="mb-3"><label className="form-label small fw-bold">Lead Mechanic *</label><select className="form-select" value={assignForm.lead_mechanic_id} onChange={(e) => setAssignForm({ ...assignForm, lead_mechanic_id: e.target.value })} required><option value="">-- Select Lead --</option>{lookups.mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
          <div className="mb-3"><label className="form-label small fw-bold">Helper Mechanic (Optional)</label><select className="form-select" value={assignForm.helper_mechanic_id} onChange={(e) => setAssignForm({ ...assignForm, helper_mechanic_id: e.target.value })}><option value="">-- None --</option>{lookups.mechanics.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setAssignModal(null)}>Cancel</button><button type="submit" className="btn btn-primary">Confirm Assign</button></div>
        </form>
      </Modal>

      {/* Modal: Task Work Detail */}
      <Modal open={Boolean(wdModal)} title={`Work Detail — ${wdModal?.complaint_task || ''}`} onClose={() => setWdModal(null)}>
        <form onSubmit={saveWorkDetail}>
          <div className="d-flex gap-3 mb-3">
            <div className="p-2 border rounded bg-light flex-fill"><small className="text-muted d-block">Odometer In</small><strong>{form.odometer_in || 0} km</strong></div>
            <div className="p-2 border rounded bg-light flex-fill"><small className="text-muted d-block">Current Odometer</small><strong>{pmTracking?.effective_odometer || form.odometer_in || 0} km</strong></div>
          </div>
          <div className="mb-3"><label className="form-label small fw-bold">Work Done *</label><textarea className="form-control" rows={3} value={wdForm.work_done} onChange={(e) => setWdForm({ ...wdForm, work_done: e.target.value })} required /></div>
          <div className="row g-3 mb-3">
            <div className="col-md-6"><label className="form-label small fw-bold">Odometer Out (km) *</label><input type="number" className="form-control" value={wdForm.odometer_out} onChange={(e) => setWdForm({ ...wdForm, odometer_out: e.target.value })} required /></div>
            <div className="col-md-6"><label className="form-label small fw-bold">Remark</label><input className="form-control" value={wdForm.remark} onChange={(e) => setWdForm({ ...wdForm, remark: e.target.value })} /></div>
          </div>
          <div className="mb-3"><label className="form-label small fw-bold">Attachments (Optional)</label><input type="file" multiple className="form-control form-control-sm" onChange={(e) => setWdFiles(Array.from(e.target.files || []))} /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setWdModal(null)}>Cancel</button><button type="submit" className="btn btn-primary">Save Work Detail</button></div>
        </form>
      </Modal>

      {/* Modal: Request Additional Parts */}
      <Modal open={addPartsModalOpen} size="xl" title="Request Additional Parts" onClose={() => setAddPartsModalOpen(false)}>
        <form onSubmit={submitAdditionalParts}>
          <input className="form-control form-control-sm mb-2" placeholder="Search item name or OEM part no..." value={addPartsSearch} onChange={(e) => setAddPartsSearch(e.target.value)} />
          <div className="table-responsive mb-3" style={{ maxHeight: 300 }}>
            <table className="table table-sm align-middle">
              <thead className="table-light"><tr><th>Sel</th><th>Item</th><th>OEM Part No</th><th className="text-end">New Stock</th><th className="text-end">Used Stock</th><th className="text-end">Rate</th><th style={{ width: 110 }}>Qty</th></tr></thead>
              <tbody>
                {filteredMasterItems.slice(0, 50).map((it) => {
                  const s = addPartsSelected[it.id] || { checked: false, qty: 1 };
                  return (
                    <tr key={it.id}>
                      <td><input type="checkbox" className="form-check-input" checked={s.checked} onChange={(e) => setAddPartsSelected({ ...addPartsSelected, [it.id]: { ...s, checked: e.target.checked } })} /></td>
                      <td>{it.item_name}</td><td>{it.oem_part_no || '-'}</td><td className="text-end">{it.in_stock ?? 0}</td><td className="text-end">{it.used_stock ?? 0}</td><td className="text-end">₹{it.std_purchase_rate || 0}</td>
                      <td><input type="number" step="0.01" min="0.01" className="form-control form-control-sm" value={s.qty} onChange={(e) => setAddPartsSelected({ ...addPartsSelected, [it.id]: { ...s, qty: e.target.value } })} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mb-3"><label className="form-label small fw-bold">Reason for Request *</label><textarea className="form-control" rows={2} value={addPartsReason} onChange={(e) => setAddPartsReason(e.target.value)} required /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setAddPartsModalOpen(false)}>Close</button><button type="submit" className="btn btn-navy">Add Selected Requests</button></div>
        </form>
      </Modal>

      {/* Modal: Quick Add Stock */}
      <Modal open={Boolean(quickStockModal)} title="Quick Add Stock" onClose={() => setQuickStockModal(null)}>
        <form onSubmit={submitQuickAddStock}>
          <div className="mb-3"><div className="small text-muted">Item</div><strong>{quickStockModal?.item_name}</strong></div>
          <div className="mb-3"><label className="form-label small fw-bold">Quantity to add ({quickStockModal?.uom}) *</label><input type="number" step="0.01" min="0.01" max="500" className="form-control" value={quickStockForm.quantity} onChange={(e) => setQuickStockForm({ ...quickStockForm, quantity: e.target.value })} required /></div>
          <div className="mb-3"><label className="form-label small fw-bold">Reason *</label><input className="form-control" value={quickStockForm.reason} onChange={(e) => setQuickStockForm({ ...quickStockForm, reason: e.target.value })} minLength={3} required /></div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setQuickStockModal(null)}>Cancel</button><button type="submit" className="btn btn-primary">Add Stock</button></div>
        </form>
      </Modal>

      {/* Modal: Return Unused Part */}
      <Modal open={Boolean(returnModal)} title="Return Unused Part" onClose={() => setReturnModal(null)}>
        <form onSubmit={submitReturnPart}>
          <div className="mb-2"><strong>{returnModal?.item_name}</strong> <small className="text-muted">(Returnable: {returnModal?.returnable_quantity ?? returnModal?.qty})</small></div>
          <div className="row g-3 mb-3">
            {Number(returnModal?.used_qty || 0) > 0 ? (
              <>
                <div className="col-md-6"><label className="form-label small fw-bold">New Qty</label><input type="number" step="0.01" min="0" className="form-control" value={returnForm.new_qty} onChange={(e) => setReturnForm({ ...returnForm, new_qty: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label small fw-bold">New Condition</label><select className="form-select" value={returnForm.new_condition} onChange={(e) => setReturnForm({ ...returnForm, new_condition: e.target.value })}><option value="Sealed">Sealed</option><option value="Opened-Usable">Opened-Usable</option><option value="Damaged">Damaged</option></select></div>
                <div className="col-md-6"><label className="form-label small fw-bold">Used Qty</label><input type="number" step="0.01" min="0" className="form-control" value={returnForm.used_qty} onChange={(e) => setReturnForm({ ...returnForm, used_qty: e.target.value })} /></div>
                <div className="col-md-6"><label className="form-label small fw-bold">Used Condition</label><select className="form-select" value={returnForm.used_condition} onChange={(e) => setReturnForm({ ...returnForm, used_condition: e.target.value })}><option value="Opened-Usable">Opened-Usable</option><option value="Damaged">Damaged</option></select></div>
              </>
            ) : (
              <>
                <div className="col-md-6"><label className="form-label small fw-bold">Quantity Returned *</label><input type="number" step="0.01" min="0.01" className="form-control" value={returnForm.qty_returned} onChange={(e) => setReturnForm({ ...returnForm, qty_returned: e.target.value })} required /></div>
                <div className="col-md-6"><label className="form-label small fw-bold">Reported Condition *</label><select className="form-select" value={returnForm.condition} onChange={(e) => setReturnForm({ ...returnForm, condition: e.target.value })} required><option value="Sealed">Sealed</option><option value="Opened-Usable">Opened-Usable</option><option value="Damaged">Damaged</option></select></div>
              </>
            )}
            <div className="col-12"><label className="form-label small fw-bold">Remark</label><textarea className="form-control" rows={2} value={returnForm.remark} onChange={(e) => setReturnForm({ ...returnForm, remark: e.target.value })} /></div>
          </div>
          <div className="d-flex justify-content-end gap-2"><button type="button" className="btn btn-secondary" onClick={() => setReturnModal(null)}>Cancel</button><button type="submit" className="btn btn-primary">Submit for Store Verification</button></div>
        </form>
      </Modal>
    </Layout>
  );
}
