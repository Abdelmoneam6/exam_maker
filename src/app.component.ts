
import { Component, signal, inject, computed, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileUploadComponent } from './components/file-upload.component';
import { QuestionCardComponent } from './components/question-card.component';
import { ExamService } from './services/exam.service';
import { Exam, Question } from './types';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FileUploadComponent, QuestionCardComponent],
  templateUrl: './app.component.html'
})
export class AppComponent implements OnDestroy {
  private examService = inject(ExamService);

  // State
  viewState = signal<'UPLOAD' | 'LOADING' | 'EXAM' | 'RESULTS'>('UPLOAD');
  loadingMessage = signal('Processing your documents...');
  exam = signal<Exam | null>(null);
  currentFiles = signal<File[]>([]);
  score = signal(0);
  maxScore = signal(0);

  // Timer State
  timeLeft = signal(0); // in seconds
  timerInterval: any = null;

  formattedTime = computed(() => {
    const t = this.timeLeft();
    const minutes = Math.floor(t / 60);
    const seconds = t % 60;
    // Display MM:SS. Note: Minutes can be > 60 (e.g., 90:00 for 1.5 hours)
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  });

  ngOnDestroy() {
    this.stopTimer();
  }

  // Methods
  async onStartExam(config: { files: File[], durationSeconds: number }) {
    const { files, durationSeconds } = config;

    this.currentFiles.set(files);
    this.viewState.set('LOADING');
    this.loadingMessage.set('Reading documents...');

    try {
      // 1. Convert files to base64
      const processedFiles: { base64: string, mimeType: string }[] = [];
      
      for (const file of files) {
        this.loadingMessage.set(`Reading ${file.name}...`);
        const base64 = await this.examService.readFileAsBase64(file);
        processedFiles.push({ base64, mimeType: file.type });
      }

      // 2. Call AI
      this.loadingMessage.set('Analyzing content and generating questions (this may take a minute)...');
      const examData = await this.examService.generateExam(processedFiles);
      
      this.exam.set(examData);
      this.viewState.set('EXAM');

      // Start timer with user specified duration
      this.startTimer(durationSeconds);

    } catch (error) {
      console.error(error);
      alert('Failed to generate exam. Please try again with fewer or smaller files.');
      this.viewState.set('UPLOAD');
    }
  }

  startTimer(seconds: number) {
    this.stopTimer();
    this.timeLeft.set(seconds);
    this.timerInterval = setInterval(() => {
      this.timeLeft.update(t => {
        if (t <= 0) {
          this.stopTimer();
          // Optional: Could auto-submit here
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  onAnswerChanged(event: { questionId: number, answer: string }) {
    const currentExam = this.exam();
    if (!currentExam) return;

    // Update the specific question with the user's answer
    const updatedQuestions = currentExam.questions.map(q => {
      if (q.id === event.questionId) {
        return { ...q, userAnswer: event.answer };
      }
      return q;
    });

    this.exam.set({ ...currentExam, questions: updatedQuestions });
  }

  submitExam() {
    this.stopTimer();
    const currentExam = this.exam();
    if (!currentExam) return;

    let calculatedScore = 0;
    let totalGradable = 0;

    currentExam.questions.forEach(q => {
      if (q.type !== 'ESSAY') {
        totalGradable++;
        if (q.userAnswer?.toLowerCase() === q.correctAnswer.toLowerCase()) {
          calculatedScore++;
        }
      }
    });

    this.score.set(calculatedScore);
    this.maxScore.set(totalGradable);
    this.viewState.set('RESULTS');
    
    // Scroll to top to show score
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  reset() {
    this.stopTimer();
    this.viewState.set('UPLOAD');
    this.exam.set(null);
    this.currentFiles.set([]);
    this.score.set(0);
  }
}
