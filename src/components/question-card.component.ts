
import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Question } from '../types';

@Component({
  selector: 'app-question-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
      <!-- Header -->
      <div class="flex items-start justify-between mb-4">
        <div class="flex items-center space-x-2">
          <span class="px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wide"
            [class.bg-blue-100]="question().type === 'MCQ'"
            [class.text-blue-700]="question().type === 'MCQ'"
            [class.bg-green-100]="question().type === 'TF'"
            [class.text-green-700]="question().type === 'TF'"
            [class.bg-purple-100]="question().type === 'ESSAY'"
            [class.text-purple-700]="question().type === 'ESSAY'"
          >
            {{ question().type }}
          </span>
          <span class="text-gray-400 text-sm">Question {{ index() + 1 }}</span>
        </div>
      </div>

      <!-- Question Text -->
      <h3 class="text-lg font-medium text-gray-900 mb-6 leading-relaxed">{{ question().questionText }}</h3>

      <!-- Answer Section -->
      <div class="space-y-3">
        
        <!-- MCQ Options -->
        @if (question().type === 'MCQ') {
          @for (option of question().options; track option) {
            <label 
              class="flex items-center p-4 border rounded-lg cursor-pointer transition-all duration-200 group"
              [class.bg-indigo-50]="isSelected(option) && !showResult()"
              [class.border-indigo-300]="isSelected(option) && !showResult()"
              [class.bg-green-50]="showResult() && isCorrectOption(option)"
              [class.border-green-500]="showResult() && isCorrectOption(option)"
              [class.bg-red-50]="showResult() && isSelected(option) && !isCorrectOption(option)"
              [class.border-red-300]="showResult() && isSelected(option) && !isCorrectOption(option)"
              [class.hover:bg-gray-50]="!showResult() && !isSelected(option)"
            >
              <input 
                type="radio" 
                [name]="'q-' + question().id" 
                [value]="option"
                [disabled]="showResult()"
                (change)="onAnswer(option)"
                [checked]="isSelected(option)"
                class="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
              >
              <span class="ml-3 text-gray-700 block w-full" 
                 [class.text-green-800]="showResult() && isCorrectOption(option)"
                 [class.font-medium]="showResult() && isCorrectOption(option)"
              >{{ option }}</span>
              
              @if (showResult() && isCorrectOption(option)) {
                <svg class="w-5 h-5 text-green-500 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                </svg>
              }
              @if (showResult() && isSelected(option) && !isCorrectOption(option)) {
                <svg class="w-5 h-5 text-red-500 ml-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              }
            </label>
          }
        }

        <!-- True/False Options -->
        @if (question().type === 'TF') {
          <div class="grid grid-cols-2 gap-4">
            @for (option of ['True', 'False']; track option) {
              <button 
                (click)="!showResult() && onAnswer(option)"
                [disabled]="showResult()"
                class="py-3 px-4 rounded-lg border font-medium transition-all duration-200 text-center"
                [class.bg-indigo-600]="isSelected(option) && !showResult()"
                [class.text-white]="isSelected(option) && !showResult()"
                [class.border-indigo-600]="isSelected(option) && !showResult()"
                [class.bg-white]="!isSelected(option) && !showResult()"
                [class.text-gray-700]="!isSelected(option) && !showResult()"
                [class.hover:bg-gray-50]="!isSelected(option) && !showResult()"
                
                [class.bg-green-600]="showResult() && isCorrectOption(option)"
                [class.text-white]="showResult() && isCorrectOption(option)"
                [class.bg-red-100]="showResult() && isSelected(option) && !isCorrectOption(option)"
                [class.text-red-700]="showResult() && isSelected(option) && !isCorrectOption(option)"
                [class.opacity-50]="showResult() && !isCorrectOption(option) && !isSelected(option)"
              >
                {{ option }}
              </button>
            }
          </div>
        }

        <!-- Essay Input -->
        @if (question().type === 'ESSAY') {
          <textarea 
            rows="4" 
            class="w-full p-4 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none bg-gray-50"
            [placeholder]="showResult() ? 'Your answer...' : 'Type your answer here...'"
            [disabled]="showResult()"
            (input)="onEssayInput($event)"
            [value]="question().userAnswer || ''"
          ></textarea>
        }
      </div>

      <!-- Explanation / Feedback -->
      @if (showResult()) {
        <div class="mt-6 p-4 rounded-lg bg-indigo-50 border border-indigo-100 animate-fade-in">
          <h4 class="text-sm font-bold text-indigo-900 uppercase tracking-wide mb-2">
            @if(question().type === 'ESSAY') { Key Points } @else { Explanation }
          </h4>
          
          @if (question().type === 'ESSAY') {
            <div class="text-indigo-800 text-sm leading-relaxed whitespace-pre-line">
              <span class="font-semibold">Model Answer Key:</span> {{ question().correctAnswer }}
            </div>
            <div class="mt-2 text-gray-600 text-xs">
              Compare your answer with the key points above.
            </div>
          } @else {
            <p class="text-indigo-800 text-sm leading-relaxed">
              {{ question().explanation }}
            </p>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    @keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
  `]
})
export class QuestionCardComponent {
  question = input.required<Question>();
  index = input.required<number>();
  showResult = input.required<boolean>();
  
  answerChange = output<{ questionId: number, answer: string }>();

  isSelected(option: string): boolean {
    return this.question().userAnswer === option;
  }

  isCorrectOption(option: string): boolean {
    return option.toLowerCase() === this.question().correctAnswer.toLowerCase();
  }

  onAnswer(answer: string) {
    this.answerChange.emit({
      questionId: this.question().id,
      answer: answer
    });
  }

  onEssayInput(event: Event) {
    const text = (event.target as HTMLTextAreaElement).value;
    this.answerChange.emit({
      questionId: this.question().id,
      answer: text
    });
  }
}
