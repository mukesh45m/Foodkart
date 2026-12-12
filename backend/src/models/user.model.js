const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullName: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
    },
    isBlocked: {
        type: Boolean,
        default: false
    },
    blockedAt: {
        type: Date,
        default: null
    },
    blockedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "admin",
        default: null
    }
},
    {
        timestamps: true
    }
)

userSchema.index({
    createdAt: -1
});

const userModel = mongoose.model('user', userSchema);
module.exports = userModel;
