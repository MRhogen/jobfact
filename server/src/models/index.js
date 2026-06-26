import { Schema } from 'mongoose';
import { getLocalConnection, getCloudConnection } from '../config/database.js';

const employeeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    dailySalary: { type: Number, required: true, min: 0 },
    phone: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const dailyRecordSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: Date, required: true },
    status: {
      type: String,
      enum: ['present', 'partial', 'absent', 'overtime', 'holiday'],
      required: true,
    },
    arrivalTime: { type: String, default: '07:00' },
    departureTime: { type: String, default: '17:00' },
    overtimeHours: { type: Number, default: 0, min: 0 },
    calculatedWage: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

dailyRecordSchema.index({ employeeId: 1, date: 1 }, { unique: true });

const advanceSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    date: { type: Date, required: true },
    amount: { type: Number, required: true, min: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

const settlementSchema = new Schema(
  {
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    totalWage: { type: Number, required: true },
    totalAdvances: { type: Number, required: true },
    remainingAmount: { type: Number, required: true },
    paidAt: { type: Date, default: null },
    isPaid: { type: Boolean, default: false },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

settlementSchema.index({ employeeId: 1, month: 1, year: 1 }, { unique: true });

const holidaySchema = new Schema(
  {
    date: { type: Date, required: true, unique: true },
    name: { type: String, required: true },
  },
  { timestamps: true }
);

function createModels(connection) {
  if (!connection) return null;
  return {
    Employee: connection.model('Employee', employeeSchema),
    DailyRecord: connection.model('DailyRecord', dailyRecordSchema),
    Advance: connection.model('Advance', advanceSchema),
    Settlement: connection.model('Settlement', settlementSchema),
    Holiday: connection.model('Holiday', holidaySchema),
  };
}

export function getModels() {
  const local = createModels(getLocalConnection());
  const cloud = createModels(getCloudConnection());
  return { local, cloud };
}

export {
  employeeSchema,
  dailyRecordSchema,
  advanceSchema,
  settlementSchema,
  holidaySchema,
};
