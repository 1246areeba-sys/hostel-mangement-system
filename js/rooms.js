/* ============================================================
   HOSTEL MANAGEMENT SYSTEM - Rooms Module
   ============================================================ */

let roomSortField = 'number';
let roomSortDir = 'asc';
let roomPage = 1;

function renderRooms() {
    const search = (document.getElementById('roomSearch')?.value || '').toLowerCase();
    const blockFilter = document.getElementById('roomBlockFilter')?.value || '';
    const categoryFilter = document.getElementById('roomCategoryFilter')?.value || '';
    const statusFilter = document.getElementById('roomStatusFilter')?.value || '';

    let rooms = DB.getAll('rooms');

    if (search) {
        rooms = rooms.filter(r =>
            (r.number && r.number.toLowerCase().includes(search)) ||
            (r.block && r.block.toLowerCase().includes(search))
        );
    }
    if (blockFilter) rooms = rooms.filter(r => r.block === blockFilter);
    if (categoryFilter) rooms = rooms.filter(r => r.category === categoryFilter);
    if (statusFilter) rooms = rooms.filter(r => r.status === statusFilter);

    rooms = DB.sort(rooms, roomSortField, roomSortDir);

    const countEl = document.getElementById('roomCount');
    if (countEl) countEl.textContent = rooms.length + ' rooms';

    const paginated = DB.paginate(rooms, roomPage, perPage);
    const tbody = document.getElementById('roomsTableBody');
    if (!tbody) return;

    if (paginated.data.length === 0) {
        tbody.innerHTML = `<tr><td colspan="9"><div class="empty-state"><i class="fas fa-door-open"></i><h4>No Rooms Found</h4><p>Click "Add Room" to add the first room.</p></div></td></tr>`;
    } else {
        let html = '';
        paginated.data.forEach(r => {
            const occupied = DB.getAll('students').filter(s => s.room === r.number && s.status === 'Active').length;
            html += `
                <tr>
                    <td><strong>${r.number}</strong></td>
                    <td>${r.block}</td>
                    <td>${r.floor}</td>
                    <td>${r.category}</td>
                    <td>${r.capacity}</td>
                    <td>${occupied}</td>
                    <td>${formatCurrency(r.rent)}</td>
                    <td>${getStatusBadge(r.status)}</td>
                    <td>
                        <div class="actions">
                            <button class="btn btn-sm btn-primary" onclick="editRoom('${r.id}')" title="Edit"><i class="fas fa-edit"></i></button>
                            <button class="btn btn-sm btn-danger" onclick="deleteRoom('${r.id}')" title="Delete"><i class="fas fa-trash"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        });
        tbody.innerHTML = html;
    }

    renderPagination(paginated, 'roomsPagination', 'goToRoomPage');
}

function goToRoomPage(page) { roomPage = page; renderRooms(); }

function filterRooms() { roomPage = 1; renderRooms(); }

function sortRooms(field) {
    if (roomSortField === field) roomSortDir = roomSortDir === 'asc' ? 'desc' : 'asc';
    else { roomSortField = field; roomSortDir = 'asc'; }
    renderRooms();
}

function openAddRoomModal() {
    document.getElementById('roomModalTitle').textContent = 'Add Room';
    document.getElementById('roomForm').reset();
    document.getElementById('roomFormId').value = '';
    openModal('roomModal');
}

function editRoom(id) {
    const room = DB.getById('rooms', id);
    if (!room) { showToast('Room not found', 'error'); return; }
    document.getElementById('roomModalTitle').textContent = 'Edit Room';
    document.getElementById('roomFormId').value = id;
    document.getElementById('rBlock').value = room.block || 'Block A';
    document.getElementById('rFloor').value = room.floor || 'Ground';
    document.getElementById('rNumber').value = room.number || '';
    document.getElementById('rCategory').value = room.category || 'Single';
    document.getElementById('rCapacity').value = room.capacity || 1;
    document.getElementById('rRent').value = room.rent || 0;
    document.getElementById('rFurniture').value = room.furniture || '';
    document.getElementById('rStatus').value = room.status || 'Available';
    openModal('roomModal');
}

function deleteRoom(id) {
    confirmAction('Are you sure you want to delete this room?', () => {
        DB.delete('rooms', id);
        showToast('Room deleted successfully', 'success');
        renderRooms();
        updateDashboardStats();
    });
}

function saveRoom() {
    const formId = document.getElementById('roomFormId').value;
    const data = {
        number: document.getElementById('rNumber').value.trim(),
        block: document.getElementById('rBlock').value,
        floor: document.getElementById('rFloor').value,
        category: document.getElementById('rCategory').value,
        capacity: parseInt(document.getElementById('rCapacity').value) || 1,
        rent: parseFloat(document.getElementById('rRent').value) || 0,
        furniture: document.getElementById('rFurniture').value.trim(),
        status: document.getElementById('rStatus').value
    };

    if (!data.number) { showToast('Room number is required', 'error'); return; }

    if (formId) {
        DB.update('rooms', formId, data);
        showToast('Room updated successfully', 'success');
    } else {
        DB.add('rooms', data);
        showToast('Room added successfully', 'success');
    }

    closeModal('roomModal');
    renderRooms();
    updateDashboardStats();
}
