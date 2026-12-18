const canvas = document.querySelector('#canvas');

new Chart(canvas, {
    type: 'bar',
    data: {
        labels: ['January', 'February', 'March', 'April', 'May', 'June'],
        datasets: [
            {
                label: '# of sales',
                data: [120, 199, 385, 105, 295, 398],
                borderWidth: 1,
                backgroundColor: [
                    'rgba(150, 12, 41, 0.83)',
                    'rgba(196, 133, 71, 0.79)',
                    'rgba(218, 168, 52, 0.81)',
                    'rgba(43, 212, 212, 0.81)',
                    'rgba(212, 34, 159, 0.7)',
                    'rgba(87, 66, 129, 0.77)'
                ],
            }, 
            {
                label: '# of customers',
                data: [105, 295, 398, 120, 199, 385],
                borderWidth: 1
            },
        ]
    },
    options: {
        scales: {
            y: {
                beginAtZero: true
            }
        }
    }
});