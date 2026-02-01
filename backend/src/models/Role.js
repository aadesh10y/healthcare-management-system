import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    enum: ['Admin', 'Doctor', 'Nurse', 'Receptionist', 'Lab Technician'],
  },
  description: {
    type: String,
    required: true,
  },
  permissions: [{
    type: String,
    enum: [
      'view_patients',
      'create_patients',
      'edit_patients',
      'delete_patients',
      'view_records',
      'create_records',
      'edit_records',
      'delete_records',
      'manage_users',
      'manage_roles',
      'view_audit_logs',
    ],
  }],
}, {
  timestamps: true,
});

// Index for faster lookups
roleSchema.index({ name: 1 });

const Role = mongoose.model('Role', roleSchema);

export default Role;
