const fs = require('fs');
let code = fs.readFileSync('public/app.js', 'utf8');

const addTaskFormCode = `
// --- MODULE: ADD TASK FORM (FULL VIEW) ---
function AddTaskForm({ token, onBack, onSuccess, showToast, prefilledCustomer, prefilledProject, prefilledSprint }) {
  const [formData, setFormData] = useState({
    name: '',
    taskType: 'External',
    billingType: 'Billable',
    startDate: '',
    endDate: '',
    actualStartDate: '',
    actualEndDate: '',
    plannedStartDate: '',
    plannedEndDate: '',
    plannedEffort: '',
    actualEffort: '',
    totalEffort: '',
    completedEffort: '',
    priority: '',
    status: 'TO DO',
    description: '',
    category: '',
    customerId: prefilledCustomer?.id || '',
    projectId: prefilledProject?.id || '',
    sprintId: prefilledSprint?.id || ''
  });

  const [customers, setCustomers] = useState(prefilledCustomer ? [prefilledCustomer] : []);
  const [projects, setProjects] = useState(prefilledProject ? [prefilledProject] : []);
  const [sprints, setSprints] = useState(prefilledSprint ? [prefilledSprint] : []);

  useEffect(() => {
    if (!prefilledCustomer) {
      fetch(\`\${API_BASE}/customers\`, { headers: { 'Authorization': \`Bearer \${token}\` } })
        .then(res => res.json())
        .then(data => setCustomers(data));
    }
    if (!prefilledProject) {
      fetch(\`\${API_BASE}/projects\`, { headers: { 'Authorization': \`Bearer \${token}\` } })
        .then(res => res.json())
        .then(data => setProjects(data));
    }
  }, [token, prefilledCustomer, prefilledProject]);

  useEffect(() => {
    if (!prefilledSprint && formData.projectId) {
      fetch(\`\${API_BASE}/projects/\${encodeURIComponent(formData.projectId)}/sprints\`, { headers: { 'Authorization': \`Bearer \${token}\` } })
        .then(res => res.json())
        .then(data => setSprints(data));
    }
  }, [formData.projectId, token, prefilledSprint]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.projectId) {
      showToast('Task Name and Project are required', 'error');
      return;
    }
    try {
      const res = await fetch(\`\${API_BASE}/tasks\`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': \`Bearer \${token}\`
        },
        body: JSON.stringify({
          name: formData.name,
          projectId: formData.projectId,
          sprintId: formData.sprintId || null,
          startDate: formData.startDate || null,
          endDate: formData.endDate || null,
          taskType: formData.taskType,
          billingType: formData.billingType,
          actualStartDate: formData.actualStartDate || null,
          actualEndDate: formData.actualEndDate || null,
          plannedStartDate: formData.plannedStartDate || null,
          plannedEndDate: formData.plannedEndDate || null,
          plannedEffort: formData.plannedEffort ? parseFloat(formData.plannedEffort) : 0,
          actualEffort: formData.actualEffort ? parseFloat(formData.actualEffort) : 0,
          totalEffort: formData.totalEffort ? parseFloat(formData.totalEffort) : 0,
          completedEffort: formData.completedEffort ? parseFloat(formData.completedEffort) : 0,
          priority: formData.priority,
          status: formData.status,
          description: formData.description,
          category: formData.category
        })
      });
      if (res.ok) {
        showToast('Task created successfully');
        onSuccess();
      } else {
        const err = await res.json();
        showToast(err.error || 'Failed to create task', 'error');
      }
    } catch (e) {
      showToast('Network error', 'error');
    }
  };

  const CSS_INPUT = "bg-white border border-slate-300 text-slate-800 rounded p-2.5 w-full font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[#007bff]/20";

  return html\`
    <div class="space-y-6 select-none">
      <div class="flex justify-between items-center border-b border-slate-100 pb-4">
        <h2 class="text-3xl font-bold font-outfit text-slate-800">Add Task</h2>
      </div>

      <div class="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
        <div class="bg-[#007bff] text-white px-6 py-3 font-bold text-base tracking-wide flex items-center">
          Project Details
        </div>
        <div class="p-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Customer<span class="text-red-500">*</span></label>
              <select disabled=\${!!prefilledCustomer} value=\${formData.customerId} onChange=\${e => setFormData({...formData, customerId: e.target.value})} class="\${CSS_INPUT} \${prefilledCustomer ? 'bg-[#eef2f6] cursor-not-allowed' : ''}">
                <option value="">Select Customer</option>
                \${customers.map(c => html\`<option value=\${c.id}>\${c.name}</option>\`)}
              </select>
            </div>
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Project<span class="text-red-500">*</span></label>
              <select disabled=\${!!prefilledProject} value=\${formData.projectId} onChange=\${e => setFormData({...formData, projectId: e.target.value})} class="\${CSS_INPUT} \${prefilledProject ? 'bg-[#eef2f6] cursor-not-allowed' : ''}">
                <option value="">Select Project</option>
                \${projects.map(p => html\`<option value=\${p.id}>\${p.name}</option>\`)}
              </select>
            </div>
            <div>
              <label class="block text-slate-800 text-sm font-bold mb-2">Sprint<span class="text-red-500">*</span></label>
              <select disabled=\${!!prefilledSprint} value=\${formData.sprintId} onChange=\${e => setFormData({...formData, sprintId: e.target.value})} class="\${CSS_INPUT} \${prefilledSprint ? 'bg-[#eef2f6] cursor-not-allowed' : ''}">
                <option value="">No Sprint</option>
                \${sprints.map(s => html\`<option value=\${s.id}>\${s.name}</option>\`)}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white border border-slate-200 rounded-lg shadow-sm">
        <div class="bg-[#007bff] text-white px-6 py-3 font-bold text-base tracking-wide flex items-center rounded-t-lg">
          Task Details
        </div>
        <div class="p-6">
          <form onSubmit=\${handleSubmit}>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task ID</label>
                <input type="text" readOnly disabled placeholder="Auto-generated" class="w-full px-4 py-2.5 bg-[#eef2f6] border border-slate-200 text-slate-700 rounded text-sm cursor-not-allowed focus:outline-none" />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task Name<span class="text-red-500">*</span></label>
                <input type="text" required value=\${formData.name} onChange=\${e => setFormData({...formData, name: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task Type<span class="text-red-500">*</span></label>
                <select value=\${formData.taskType} onChange=\${e => setFormData({...formData, taskType: e.target.value})} class=\${CSS_INPUT}>
                  <option value="External">External</option>
                  <option value="Internal">Internal</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Billing Type<span class="text-red-500">*</span></label>
                <select value=\${formData.billingType} onChange=\${e => setFormData({...formData, billingType: e.target.value})} class=\${CSS_INPUT}>
                  <option value="Billable">Billable</option>
                  <option value="Non-Billable">Non-Billable</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Start Date</label>
                <input type="date" value=\${formData.startDate} onChange=\${e => setFormData({...formData, startDate: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">End Date</label>
                <input type="date" value=\${formData.endDate} onChange=\${e => setFormData({...formData, endDate: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Actual Start Date</label>
                <input type="date" value=\${formData.actualStartDate} onChange=\${e => setFormData({...formData, actualStartDate: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Actual End Date</label>
                <input type="date" value=\${formData.actualEndDate} onChange=\${e => setFormData({...formData, actualEndDate: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Planned Start Date</label>
                <input type="date" value=\${formData.plannedStartDate} onChange=\${e => setFormData({...formData, plannedStartDate: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Planned End Date</label>
                <input type="date" value=\${formData.plannedEndDate} onChange=\${e => setFormData({...formData, plannedEndDate: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Planned Effort</label>
                <input type="number" step="0.1" value=\${formData.plannedEffort} onChange=\${e => setFormData({...formData, plannedEffort: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Actual Effort</label>
                <input type="number" step="0.1" value=\${formData.actualEffort} onChange=\${e => setFormData({...formData, actualEffort: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Total Effort</label>
                <input type="number" step="0.1" value=\${formData.totalEffort} onChange=\${e => setFormData({...formData, totalEffort: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Completed Effort</label>
                <input type="number" step="0.1" value=\${formData.completedEffort} onChange=\${e => setFormData({...formData, completedEffort: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Priority</label>
                <input type="text" value=\${formData.priority} onChange=\${e => setFormData({...formData, priority: e.target.value})} class=\${CSS_INPUT} />
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Task Status<span class="text-red-500">*</span></label>
                <select value=\${formData.status} onChange=\${e => setFormData({...formData, status: e.target.value})} class=\${CSS_INPUT}>
                  <option value="TO DO">TO DO</option>
                  <option value="IN PROGRESS">IN PROGRESS</option>
                  <option value="DONE">DONE</option>
                </select>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Description</label>
                <textarea value=\${formData.description} onChange=\${e => setFormData({...formData, description: e.target.value})} class="\${CSS_INPUT} h-24 resize-none"></textarea>
              </div>
              <div>
                <label class="block text-slate-800 text-sm font-bold mb-2">Category</label>
                <input type="text" value=\${formData.category} onChange=\${e => setFormData({...formData, category: e.target.value})} class=\${CSS_INPUT} />
              </div>
            </div>
            
            <div class="mt-8 border-t border-slate-100 pt-5 flex justify-end space-x-3">
              <button type="submit" class="px-5 py-2 bg-[#28a745] hover:bg-green-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all">
                <span>✓ Save</span>
              </button>
              <button type="button" onClick=\${onBack} class="px-5 py-2 bg-[#dc3545] hover:bg-red-700 text-white font-bold text-sm rounded shadow flex items-center space-x-1 hover:shadow-md transition-all">
                <span>✗ Cancel</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  \`;
}
`;

// Insert AddTaskForm before TaskDetailView
const taskDetailIdx = code.indexOf('function TaskDetailView(');
code = code.slice(0, taskDetailIdx) + addTaskFormCode + '\n' + code.slice(taskDetailIdx);

// Update TasksListView
const tasksListPattern = /function TasksListView\(\{.*?\}\) \{([\s\S]*?)return html\`/m;
const tasksListMatch = code.match(tasksListPattern);
if (tasksListMatch) {
  let newTasksListView = tasksListMatch[0].replace('const [list, setList] = useState([]);', 'const [list, setList] = useState([]);\n  const [isAdding, setIsAdding] = useState(false);');
  
  // Replace the Add Task button action
  newTasksListView = newTasksListView.replace(/onClick=\$\{openAddTaskModal\}/, 'onClick=${() => setIsAdding(true)}');
  
  // Conditionally render AddTaskForm
  newTasksListView = newTasksListView.replace(/return html\`/, `
  if (isAdding) {
    return html\`<\${AddTaskForm} token=\${token} onBack=\${() => setIsAdding(false)} onSuccess=\${() => { setIsAdding(false); fetchTasks(); }} showToast=\${showToast} />\`;
  }
  return html\``);
  code = code.replace(tasksListMatch[0], newTasksListView);
}

// Ensure TasksListView gets showToast prop in ViewRouter
code = code.replace(/<\$\{TasksListView\} token=\$\{token\} activeRole=\$\{activeRole\} onViewDetail=\$\{onViewDetail\} openAddTaskModal=\$\{openAddTaskModal\} \/>/, 
  '<${TasksListView} token=${token} activeRole=${activeRole} onViewDetail=${onViewDetail} showToast=${showToast} />');

// Update SprintDetailView
const sprintDetailTasksListPattern = /Tasks List\s*<\/button>\s*<\/div>\s*\$\{activeTab === 'details' \? html\`/m;
if (code.match(sprintDetailTasksListPattern)) {
  // Add state to SprintDetailView
  code = code.replace('const [tasks, setTasks] = useState([]);', 'const [tasks, setTasks] = useState([]);\n  const [isAddingTask, setIsAddingTask] = useState(false);');
  
  // Add the "Add Task" button to the Sprint Tasks list view
  const sprintTasksTableHeaderPattern = /<!-- Sprint Tasks list table -->\s*<div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6/m;
  const newHeader = `
        <!-- Sprint Tasks list table -->
        <div class="bg-white border-x border-b border-slate-200 rounded-b-2xl p-6 shadow-sm flex flex-col overflow-hidden">
          \${isAddingTask ? html\`
            <\${AddTaskForm} 
              token=\${token} 
              onBack=\${() => setIsAddingTask(false)} 
              onSuccess=\${() => { 
                setIsAddingTask(false); 
                fetch(\\\`\${API_BASE}/sprints/\${encodeURIComponent(id)}/tasks\\\`, { headers: { 'Authorization': \\\`Bearer \${token}\\\` } })
                  .then(res => res.json())
                  .then(data => setTasks(data));
              }} 
              showToast=\${showToast}
              prefilledCustomer=\${sprint.project.customer}
              prefilledProject=\${sprint.project}
              prefilledSprint=\${sprint}
            />
          \` : html\`
            <div class="flex justify-end mb-4">
              \${(activeRole === 'PMO' || activeRole === 'Manager') && html\`
                <button onClick=\${() => setIsAddingTask(true)} class="px-4 py-2 bg-[#007bff] hover:bg-blue-700 text-white font-bold text-xs rounded shadow flex items-center space-x-1.5 transition-all">
                  <i data-lucide="plus" class="w-4 h-4"></i>
                  <span>Add Task</span>
                </button>
              \`}
            </div>
            <div class="overflow-x-auto">
`;
  code = code.replace(sprintTasksTableHeaderPattern, newHeader);
  
  // close the html block properly for the else branch
  code = code.replace(/<\/table>\s*<\/div>\s*<!-- Pagination -->/, `</table>\n          </div>\n          \`}\n\n          <!-- Pagination -->`);
}

fs.writeFileSync('public/app.js', code);
console.log("Updated app.js successfully");
