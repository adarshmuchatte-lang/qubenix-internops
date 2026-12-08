require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { connectDatabase } = require('../src/config/db');
const User = require('../src/models/User');
const Intern = require('../src/models/Intern');
const Task = require('../src/models/Task');

const daysFromNow = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(17, 0, 0, 0); return d; };

async function main() {
  const isProduction = process.env.NODE_ENV === 'production';
  if (isProduction && process.env.ALLOW_DEMO_SEED_IN_PRODUCTION !== 'true') {
    throw new Error('Demo seeding is disabled in production by default. Set ALLOW_DEMO_SEED_IN_PRODUCTION=true only for an intentionally seeded assessment demo.');
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || /replace-with|change-me/i.test(process.env.JWT_SECRET)) throw new Error('JWT_SECRET must be set to a random string of at least 32 characters.');
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@qubenix.demo').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe_Admin_2026!';
  const demoInternPassword = process.env.DEMO_INTERN_PASSWORD || 'ChangeMe_Intern_2026!';
  if (isProduction && (!process.env.ADMIN_EMAIL || /@qubenix\.demo$/i.test(adminEmail) || adminPassword.length < 16 || /change.?me|admin_2026/i.test(adminPassword) || demoInternPassword.length < 16 || /change.?me|intern_2026/i.test(demoInternPassword))) {
    throw new Error('Production demo seeding requires a non-demo ADMIN_EMAIL plus custom passwords of at least 16 characters for both admin and demo intern accounts.');
  }
  await connectDatabase();
  const admin = await User.findOneAndUpdate(
    { email: adminEmail },
    { $set: { name: process.env.ADMIN_NAME || 'Qubenix Administrator', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 12), role: 'admin', intern: null } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const source = [
    ['Aarav Mehta', 'aarav.mehta@qubenix.demo', '+91 98765 10201', 'Engineering', -42, 'Active'],
    ['Sana Iyer', 'sana.iyer@qubenix.demo', '+91 98765 10202', 'Product', -36, 'Active'],
    ['Kabir Shah', 'kabir.shah@qubenix.demo', '+91 98765 10203', 'Design', -30, 'Active'],
    ['Meera Nair', 'meera.nair@qubenix.demo', '+91 98765 10204', 'Data & AI', -23, 'Active'],
    ['Rohan Kapoor', 'rohan.kapoor@qubenix.demo', '+91 98765 10205', 'Engineering', -18, 'Active'],
    ['Ananya Rao', 'ananya.rao@qubenix.demo', '+91 98765 10206', 'Marketing', -9, 'Inactive']
  ];
  const interns = [];
  const internPasswordHash = await bcrypt.hash(demoInternPassword, 12);
  for (const [name, email, phone, department, joinedOffset, status] of source) {
    let user = await User.findOne({ email });
    if (!user) user = await User.create({ name, email, passwordHash: internPasswordHash, role: 'intern' });
    else await User.updateOne({ _id: user._id }, { $set: { name, role: 'intern' } });
    let intern = await Intern.findOne({ email });
    if (!intern) intern = await Intern.create({ name, email, phone, department, joiningDate: daysFromNow(joinedOffset), status, user: user._id });
    else await Intern.updateOne({ _id: intern._id }, { $set: { name, phone, department, status, user: user._id } });
    await User.updateOne({ _id: user._id }, { $set: { intern: intern._id } });
    interns.push(intern);
  }

  const tasks = [
    ['Polish onboarding flow', 'Review the current onboarding journey and document friction points with clear recommendations.', 0, 'High', 'In Progress', -1],
    ['Build reusable table component', 'Create a responsive, accessible data table with sorting, filtering and empty states.', 0, 'Urgent', 'Pending', 2],
    ['Competitive landscape research', 'Compare five competitors and prepare a concise market insight summary.', 1, 'Medium', 'Completed', -4],
    ['Define MVP success metrics', 'Recommend key product metrics and explain how each one will be measured.', 1, 'High', 'In Progress', 1],
    ['Create design system foundations', 'Define color tokens, type scale, spacing and core component states.', 2, 'High', 'Pending', 3],
    ['Audit accessibility issues', 'Audit key screens for contrast, keyboard navigation and semantic markup.', 2, 'Medium', 'Completed', -2],
    ['Customer churn exploration', 'Explore the sample dataset and identify three hypotheses worth validating.', 3, 'Urgent', 'In Progress', 0],
    ['Prepare model evaluation notes', 'Summarize baseline metrics, limitations and possible next experiments.', 3, 'Medium', 'Pending', 5],
    ['API integration tests', 'Write test cases for authentication, validation and the primary task workflow.', 4, 'High', 'Pending', 4],
    ['Refactor error handling', 'Standardize API errors and document the client-facing response contract.', 4, 'Low', 'Completed', -3],
    ['Campaign performance brief', 'Prepare a one-page performance summary with key learnings and next actions.', 1, 'Low', 'Pending', 6],
    ['Improve dashboard information hierarchy', 'Review dashboard priorities and propose improvements for scanability.', 0, 'Medium', 'In Progress', 7]
  ];
  for (const [title, description, internIndex, priority, status, dueOffset] of tasks) {
    await Task.findOneAndUpdate(
      { title, intern: interns[internIndex]._id },
      { $setOnInsert: {
        title, description, intern: interns[internIndex]._id, assignedBy: admin._id, priority, status,
        deadline: daysFromNow(dueOffset), completedAt: status === 'Completed' ? daysFromNow(-1) : null,
        submission: status === 'Completed' ? { description: 'Completed the requested work and added the outcome notes for review.', url: 'https://github.com/', submittedAt: daysFromNow(-2), status: 'Approved', reviewNote: 'Good delivery; requirements covered.', reviewedAt: daysFromNow(-1) } : {}
      } }, { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }
  const reviewTask = await Task.findOne({ title: 'Define MVP success metrics', intern: interns[1]._id });
  if (reviewTask && (!reviewTask.submission || reviewTask.submission.status === 'Not Submitted')) {
    reviewTask.submission = {
      description: 'I mapped the primary product metrics, drafted event definitions and added a short note explaining how each metric supports the MVP goals.',
      url: 'https://github.com/', submittedAt: daysFromNow(-1), status: 'Pending Review', reviewNote: '', reviewedAt: null
    };
    await reviewTask.save();
  }

  const totalInterns = await Intern.countDocuments();
  const totalTasks = await Task.countDocuments();
  console.log('\nDemo data ready.');
  console.log(`Current database: ${totalInterns} interns, ${totalTasks} tasks.`);
  if (process.env.NODE_ENV === 'production') {
    console.log('For security, account passwords are not printed in production logs. Use the configured ADMIN_EMAIL / ADMIN_PASSWORD and DEMO_INTERN_PASSWORD values.\n');
  } else {
    console.log(`Admin: ${adminEmail}`);
    console.log(`Admin password: ${adminPassword}`);
    console.log(`Demo intern: ${source[0][1]}`);
    console.log(`Intern password: ${demoInternPassword}\n`);
  }
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
