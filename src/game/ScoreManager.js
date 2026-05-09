// /**
//  * Score Manager - Handles game scoring
//  */

// export class ScoreManager {
//     constructor() {
//         this.frames = [];
//         this.currentFrame = 0;
//         this.totalScore = 0;
//         // أضف في constructor
//         this.frames.push({
//             frame: i + 1,
//             firstThrow: null,  // null بدل 0
//             secondThrow: null,
//             isStrike: false,
//             isSpare: false,
//             score: 0
//         });


//         // ✅ FIX 3: Use null instead of 0 to track "not thrown yet"
//         // Previously checking (frame.firstThrow === 0) was ambiguous —
//         // a gutter ball also returns 0, so the second throw was never recorded correctly
//         this._initFrames();
//     }

//     _initFrames() {
//         this.frames = [];
//         for (let i = 0; i < 10; i++) {
//             this.frames.push({
//                 frame: i + 1,
//                 firstThrow: null,   // null = not thrown yet
//                 secondThrow: null,
//                 isStrike: false,
//                 isSpare: false,
//                 score: 0
//             });
//         }
//     }

//     /**
//      * Record a throw
//      */
//     recordThrow(pinsKnockedDown) {
//         if (this.currentFrame >= 10) {
//             return false; // Game over
//         }

//         const frame = this.frames[this.currentFrame];

//         // First throw of frame
//        if (frame.firstThrow === null) {
//             frame.firstThrow = pinsKnockedDown;

//             // Check for strike
//             if (pinsKnockedDown === 10) {
//                 frame.isStrike = true;
//                 frame.score = 10;
//                 this.calculateFrameScore(this.currentFrame);
//                 this.currentFrame++;
//                 return true;
//             }

//             return false; // Need second throw
//         }
//         // Second throw of frame
//       else if (frame.secondThrow === null) {
//             frame.secondThrow = pinsKnockedDown;
//             frame.score = frame.firstThrow + frame.secondThrow;

//             // Check for spare
//             if (frame.score === 10) {
//                 frame.isSpare = true;
//             }

//             this.calculateFrameScore(this.currentFrame);
//             this.currentFrame++;
//             return true;
//         }

//         return false;
//     }

//     /**
//      * Calculate score for a frame
//      */
//     calculateFrameScore(frameIndex) {
//         const frame = this.frames[frameIndex];

//         if (frameIndex === 0) {
//             this.totalScore = frame.score;
//         } else {
//             let frameScore = frame.score;

//             const prevFrame = this.frames[frameIndex - 1];
//             if (prevFrame.isSpare) {
//                 frameScore += frame.firstThrow;
//             } else if (prevFrame.isStrike) {
//                 if (frame.isStrike) {
//                     frameScore += 10;
//                     if (frameIndex + 1 < 10) {
//                         frameScore += this.frames[frameIndex + 1].firstThrow ?? 0;
//                     }
//                 } else {
//                     frameScore += frame.firstThrow + frame.secondThrow;
//                 }
//             }

//             this.totalScore += frameScore;
//         }
//     }

//     /**
//      * Get current frame number (1-based)
//      */
//     getCurrentFrame() {
//         return this.currentFrame + 1;
//     }

//     /**
//      * Get current frame score
//      */
//     getCurrentFrameScore() {
//         if (this.currentFrame >= 10) return 0;
//         return this.frames[this.currentFrame].score;
//     }

//     /**
//      * Get total score
//      */
//     getTotalScore() {
//         return this.totalScore;
//     }

//     /**
//      * Get frames
//      */
//     getFrames() {
//         return this.frames;
//     }

//     /**
//      * Check if game is over
//      */
//     isGameOver() {
//         return this.currentFrame >= 10;
//     }

//     /**
//      * Reset score
//      */
//     reset() {
//         this.currentFrame = 0;
//         this.totalScore = 0;
//         this._initFrames();
//     }

//     /**
//      * Get frame statistics
//      */
//     getStatistics() {
//         const stats = {
//             strikes: 0,
//             spares: 0,
//             gutterBalls: 0,
//             avgPinsPerFrame: 0
//         };

//         let totalPins = 0;

//         this.frames.forEach(frame => {
//             if (frame.isStrike) stats.strikes++;
//             if (frame.isSpare) stats.spares++;
//             if (frame.firstThrow === 0) stats.gutterBalls++;
//             totalPins += frame.score;
//         });

//         stats.avgPinsPerFrame = (totalPins / this.frames.length).toFixed(1);

//         return stats;
//     }
// }
/**
 * Score Manager - Handles game scoring
 */

export class ScoreManager {
    constructor() {
        this.frames = [];
        this.currentFrame = 0;
        this.totalScore = 0;

        // Initialize 10 frames
        this._initFrames();
    }

    _initFrames() {
        this.frames = [];
        for (let i = 0; i < 10; i++) {
            this.frames.push({
                frame: i + 1,
                firstThrow: null,
                secondThrow: null,
                isStrike: false,
                isSpare: false,
                score: 0
            });
        }
    }

    /**
     * Record a throw
     */
    recordThrow(pinsKnockedDown) {
        if (this.currentFrame >= 10) return false;

        const frame = this.frames[this.currentFrame];

        // First throw
        if (frame.firstThrow === null) {
            frame.firstThrow = pinsKnockedDown;

            if (pinsKnockedDown === 10) {
                frame.isStrike = true;
                frame.score = 10;
                this.calculateFrameScore(this.currentFrame);
                this.currentFrame++;
                return true;
            }

            return false;
        }

        // Second throw
        if (frame.secondThrow === null) {
            frame.secondThrow = pinsKnockedDown;
            frame.score = frame.firstThrow + frame.secondThrow;

            if (frame.score === 10) {
                frame.isSpare = true;
            }

            this.calculateFrameScore(this.currentFrame);
            this.currentFrame++;
            return true;
        }

        return false;
    }

    /**
     * Calculate score for a frame
     */
    calculateFrameScore(frameIndex) {
        const frame = this.frames[frameIndex];

        if (frameIndex === 0) {
            this.totalScore = frame.score;
            return;
        }

        let frameScore = frame.score;
        const prev = this.frames[frameIndex - 1];

        // Spare bonus
        if (prev.isSpare) {
            frameScore += frame.firstThrow;
        }

        // Strike bonus
        else if (prev.isStrike) {
            if (frame.isStrike) {
                frameScore += 10;
                if (frameIndex + 1 < 10) {
                    frameScore += this.frames[frameIndex + 1].firstThrow ?? 0;
                }
            } else {
                frameScore += frame.firstThrow + frame.secondThrow;
            }
        }

        this.totalScore += frameScore;
    }

    getCurrentFrame() {
        return this.currentFrame + 1;
    }

    getCurrentFrameScore() {
        if (this.currentFrame >= 10) return 0;
        return this.frames[this.currentFrame].score;
    }

    getTotalScore() {
        return this.totalScore;
    }

    getFrames() {
        return this.frames;
    }

    isGameOver() {
        return this.currentFrame >= 10;
    }

    reset() {
        this.currentFrame = 0;
        this.totalScore = 0;
        this._initFrames();
    }

    getStatistics() {
        const stats = {
            strikes: 0,
            spares: 0,
            gutterBalls: 0,
            avgPinsPerFrame: 0
        };

        let totalPins = 0;

        this.frames.forEach(frame => {
            if (frame.isStrike) stats.strikes++;
            if (frame.isSpare) stats.spares++;
            if (frame.firstThrow === 0) stats.gutterBalls++;
            totalPins += frame.score;
        });

        stats.avgPinsPerFrame = (totalPins / this.frames.length).toFixed(1);

        return stats;
    }
}
