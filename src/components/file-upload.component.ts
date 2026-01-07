
import { Component, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-file-upload',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      class="w-full max-w-2xl mx-auto p-8 bg-white rounded-xl shadow-lg border-2 border-dashed transition-all duration-200"
      [class.border-indigo-400]="isDragging()"
      [class.bg-indigo-50]="isDragging()"
      [class.border-gray-300]="!isDragging()"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)"
    >
      <div class="flex flex-col items-center justify-center space-y-4 text-center">
        <div class="p-4 bg-indigo-100 rounded-full">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-10 h-10 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
        </div>
        
        <div>
          <h3 class="text-xl font-bold text-gray-800">Upload Study Materials</h3>
          <p class="text-gray-500 mt-1">Drag & drop PDF files here, or click to browse</p>
        </div>

        <input 
          type="file" 
          #fileInput 
          multiple 
          accept=".pdf"
          class="hidden" 
          (change)="onFileSelected($event)"
        >

        <button 
          (click)="fileInput.click()"
          class="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm transition-colors"
        >
          Select PDF Files
        </button>

        @if (files().length > 0) {
          <div class="w-full mt-6 space-y-2">
            <p class="text-sm font-semibold text-gray-500 text-left uppercase tracking-wider">Selected Files</p>
            @for (file of files(); track file.name) {
              <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div class="flex items-center space-x-3 overflow-hidden">
                  <svg class="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4zm2 6a1 1 0 011-1h6a1 1 0 110 2H7a1 1 0 01-1-1zm1 3a1 1 0 100 2h6a1 1 0 100-2H7z" clip-rule="evenodd" />
                  </svg>
                  <span class="text-sm text-gray-700 truncate">{{ file.name }}</span>
                  <span class="text-xs text-gray-400">({{ (file.size / 1024 / 1024).toFixed(2) }} MB)</span>
                </div>
                <button 
                  (click)="removeFile(file)"
                  class="p-1 hover:bg-red-100 rounded-full text-gray-400 hover:text-red-500 transition-colors"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            }
          </div>

          <!-- Timer Configuration -->
          <div class="w-full mt-6 bg-indigo-50 p-4 rounded-lg border border-indigo-100">
            <h4 class="text-sm font-bold text-indigo-900 uppercase tracking-wide mb-3 text-left">Set Exam Duration</h4>
            <div class="grid grid-cols-2 gap-4">
              <div class="text-left">
                <label class="block text-xs font-semibold text-gray-600 mb-1">Hours</label>
                <input 
                  type="number" 
                  min="0" 
                  max="24"
                  [value]="hours()"
                  (input)="updateHours($event)"
                  class="w-full px-3 py-2 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-shadow"
                >
              </div>
              <div class="text-left">
                <label class="block text-xs font-semibold text-gray-600 mb-1">Minutes</label>
                <input 
                  type="number" 
                  min="0" 
                  max="59"
                  [value]="minutes()"
                  (input)="updateMinutes($event)"
                  class="w-full px-3 py-2 bg-white border border-gray-300 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-shadow"
                >
              </div>
            </div>
             <p class="text-xs text-indigo-500 mt-2 text-left font-medium">
               Total Time: {{ hours() }}h {{ minutes() }}m
             </p>
          </div>

          <button 
            (click)="onGenerate()"
            class="w-full mt-6 py-3 bg-gray-900 hover:bg-black text-white font-bold rounded-lg shadow-lg transform transition hover:-translate-y-0.5"
          >
            Generate Exam
          </button>
        }
      </div>
    </div>
  `
})
export class FileUploadComponent {
  files = signal<File[]>([]);
  isDragging = signal(false);
  
  // Timer state
  hours = signal(0);
  minutes = signal(45);

  // Updated output to include duration
  examInitiated = output<{ files: File[], durationSeconds: number }>();

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging.set(false);
    
    if (event.dataTransfer?.files) {
      this.addFiles(Array.from(event.dataTransfer.files));
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.addFiles(Array.from(input.files));
    }
  }

  addFiles(newFiles: File[]) {
    const pdfs = newFiles.filter(f => f.type === 'application/pdf');
    if (pdfs.length === 0) {
      alert("Please upload PDF files only.");
      return;
    }
    this.files.update(current => [...current, ...pdfs]);
  }

  removeFile(fileToRemove: File) {
    this.files.update(current => current.filter(f => f !== fileToRemove));
  }

  updateHours(event: Event) {
    const value = parseInt((event.target as HTMLInputElement).value);
    this.hours.set(isNaN(value) ? 0 : Math.max(0, value));
  }

  updateMinutes(event: Event) {
    const value = parseInt((event.target as HTMLInputElement).value);
    this.minutes.set(isNaN(value) ? 0 : Math.max(0, value));
  }

  onGenerate() {
    const durationSeconds = (this.hours() * 3600) + (this.minutes() * 60);
    
    if (durationSeconds <= 0) {
      alert("Please set a valid duration (at least 1 minute).");
      return;
    }

    this.examInitiated.emit({
      files: this.files(),
      durationSeconds: durationSeconds
    });
  }
}
