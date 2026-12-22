/* Výpočet čtenářských statistik a vykreslování grafů přes Chart.js */
'use strict';

window.BookStats = (function () {
  const MONTHS = ['Led', 'Úno', 'Bře', 'Dub', 'Kvě', 'Čer', 'Čvc', 'Srp', 'Zář', 'Říj', 'Lis', 'Pro'];
  let monthlyChartInstance = null;
  let statusChartInstance = null;

  function calculateStats(books, goal) {
    const readingCount = books.filter((b) => b.status === 'reading').length;
    const finishedBooks = books.filter((b) => b.status === 'finished');
    const finishedCount = finishedBooks.length;
    const wantCount = books.filter((b) => b.status === 'want_to_read').length;

    const totalPagesRead = books.reduce((sum, book) => {
      if (book.status === 'finished') {
        return sum + Math.max(book.pagesRead || 0, book.pageCount || 0);
      }
      return sum + (book.pagesRead || 0);
    }, 0);

    const ratedBooks = books.filter((b) => b.rating > 0);
    const avgRating = ratedBooks.length > 0
      ? (ratedBooks.reduce((sum, b) => sum + b.rating, 0) / ratedBooks.length).toFixed(1)
      : '–';

    const monthlyFinished = new Array(12).fill(0);
    let finishedThisYear = 0;

    finishedBooks.forEach((book) => {
      const dateStr = String(book.finishDate || '');
      const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!match) {
        return;
      }
      const year = parseInt(match[1], 10);
      const monthIndex = parseInt(match[2], 10) - 1;
      if (year === goal.year && monthIndex >= 0 && monthIndex < 12) {
        monthlyFinished[monthIndex] += 1;
        finishedThisYear += 1;
      }
    });

    const goalTarget = Math.max(1, goal.target || 12);
    const goalPercent = Math.min(100, Math.round((finishedThisYear / goalTarget) * 100));

    return {
      totalBooks: books.length,
      readingCount,
      finishedCount,
      wantCount,
      totalPagesRead,
      avgRating,
      goalYear: goal.year,
      goalTarget,
      finishedThisYear,
      goalPercent,
      monthlyFinished
    };
  }

  function destroyCharts() {
    if (monthlyChartInstance) {
      monthlyChartInstance.destroy();
      monthlyChartInstance = null;
    }
    if (statusChartInstance) {
      statusChartInstance.destroy();
      statusChartInstance = null;
    }
  }

  function renderCharts(stats) {
    if (typeof window.Chart === 'undefined') {
      return;
    }

    const monthlyCanvas = document.getElementById('monthly-chart');
    const monthlyEmpty = document.getElementById('monthly-chart-empty');
    const statusCanvas = document.getElementById('status-chart');
    const statusEmpty = document.getElementById('status-chart-empty');

    destroyCharts();

    const hasMonthlyData = stats.monthlyFinished.some((count) => count > 0);
    monthlyEmpty.hidden = hasMonthlyData;

    monthlyChartInstance = new window.Chart(monthlyCanvas, {
      type: 'bar',
      data: {
        labels: MONTHS,
        datasets: [
          {
            label: 'Přečtené knihy',
            data: stats.monthlyFinished,
            backgroundColor: '#3f6251',
            borderRadius: 6,
            maxBarThickness: 36
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              precision: 0
            },
            grid: {
              color: '#ebe6dc'
            }
          },
          x: {
            grid: {
              display: false
            }
          }
        }
      }
    });

    const hasStatusData = stats.totalBooks > 0;
    statusCanvas.parentElement.hidden = !hasStatusData;
    statusEmpty.hidden = hasStatusData;

    if (hasStatusData) {
      statusChartInstance = new window.Chart(statusCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Právě čtu', 'Přečteno', 'Chci přečíst'],
          datasets: [
            {
              data: [stats.readingCount, stats.finishedCount, stats.wantCount],
              backgroundColor: ['#3f6251', '#b5654d', '#d4a359'],
              borderColor: '#ffffff',
              borderWidth: 3
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '62%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                padding: 16,
                usePointStyle: true
              }
            }
          }
        }
      });
    }
  }

  return {
    calculateStats,
    renderCharts
  };
})();
