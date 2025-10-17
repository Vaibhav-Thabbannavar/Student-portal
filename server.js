// server.js

// 1. Import Dependencies
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');

// 2. Initialize Express App
const app = express();
const PORT = 3000;

// 3. Middleware Setup
app.use(cors()); // Allows requests from your frontend
app.use(bodyParser.json()); // Parses incoming JSON requests

// 4. MongoDB Connection
const MONGO_URI = 'mongodb+srv://vaibhavthabbannavar_db_user:vE6YfJjpFeATqT2h@cluster0.f1ujuol.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0'; // Your local MongoDB connection string
mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('MongoDB connected');
        seedCourses(); // Add some default courses to the DB if they don't exist
    })
    .catch(err => console.log('MongoDB connection error:', err));

// 5. Define Mongoose Schemas and Models

// User Schema
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    registeredCourses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }]
});

const User = mongoose.model('User', userSchema);

// Course Schema
const courseSchema = new mongoose.Schema({
    title: { type: String, required: true },
    code: { type: String, required: true, unique: true },
    description: { type: String, required: true },
    credits: { type: Number, required: true },
});

const Course = mongoose.model('Course', courseSchema);

// 6. API Endpoints (Routes)

// --- User Registration ---
app.post('/api/register', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check if user already exists
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(400).json({ message: 'Username already taken.' });
        }

        // Hash the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create and save new user
        const newUser = new User({ username, password: hashedPassword });
        await newUser.save();

        res.status(201).json({ message: 'User registered successfully!' });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Server error during registration.' });
    }
});

// --- User Login ---
app.post('/api/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ message: 'Invalid credentials.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: 'Invalid credentials.' });
        }
        
        // On successful login, send back the user data (excluding password)
        res.status(200).json({ 
            message: 'Login successful!',
            userId: user._id, // Send userId to frontend
            username: user.username,
            registeredCourses: user.registeredCourses
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login.' });
    }
});

// --- Get All Courses ---
app.get('/api/courses', async (req, res) => {
    try {
        const courses = await Course.find();
        res.status(200).json(courses);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching courses.' });
    }
});

// --- Register for a Course ---
app.post('/api/register-course', async (req, res) => {
    try {
        const { userId, courseId } = req.body;
        
        const user = await User.findById(userId);
        const course = await Course.findById(courseId);

        if (!user || !course) {
            return res.status(404).json({ message: 'User or course not found.' });
        }

        // Check if already registered
        if (user.registeredCourses.includes(courseId)) {
            return res.status(400).json({ message: 'You are already registered for this course.' });
        }
        
        user.registeredCourses.push(courseId);
        await user.save();

        res.status(200).json({ message: `Successfully registered for ${course.title}!` });

    } catch (error) {
        console.error('Course registration error:', error);
        res.status(500).json({ message: 'Server error during course registration.' });
    }
});


// 7. Start the Server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});


// 8. Seeder function to add initial courses to the database
async function seedCourses() {
    try {
        const count = await Course.countDocuments();
        if (count === 0) {
            const courses = [
                { title: 'Introduction to Web Development', code: 'CS101', description: 'Learn the fundamentals of HTML, CSS, and JavaScript.', credits: 3 },
                { title: 'Node.js for Beginners', code: 'CS201', description: 'Build scalable backend applications with Node.js and Express.', credits: 4 },
                { title: 'MongoDB Essentials', code: 'DB301', description: 'Master NoSQL databases with MongoDB.', credits: 3 },
                { title: 'Advanced CSS and Animations', code: 'CS305', description: 'Dive deep into modern CSS features like Flexbox, Grid, and animations.', credits: 3 },
                { title: 'Data Structures and Algorithms', code: 'CS401', description: 'Understand fundamental data structures and algorithms.', credits: 4 },
                 { title: 'Cloud Computing Fundamentals', code: 'IT501', description: 'Explore the basics of cloud services and architecture.', credits: 3 }
            ];
            await Course.insertMany(courses);
            console.log('Default courses have been added to the database.');
        }
    } catch (error) {
        console.error('Error seeding courses:', error);
    }
}
