const canvas = document.querySelector('#canvas');

const fetchData = async () => {
    const url = 'https://api.openweathermap.org/data/2.5/forecast?lat=51.5&lon=-0.12&appid=7659dac6387be0e52b02e162b8aecd64';
    const response = await fetch(url);
    const data = await response.json();
    return data;
};

const displayData = (data) => {
    const labels = data.list.map((item) => item.dt_txt);
    const dataset = {
        label: '3-hour temperatures',
        data: data.list.map((item) => item.main.temp),
    };
    
    new Chart(canvas, {
        type: 'line',
        data: { labels, datasets: [dataset] }
    });
};

(async () => {
    try {
        const data = await fetchData();
        displayData(data);
    } catch (err) {
        console.error(err);
    }
})();
/*
new Chart(canvas, {
    type: 'polarArea',
    data: {
        labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        datasets: [
            {
                label: 'Number of tasks',
                data: [5, 0, 15, 12, 13, 3, 1],
                borderWidth: 2,
                backgroundColor: [
                    'rgba(255, 99, 132, 0.2)',
                    'rgba(255, 159, 64, 0.2)',
                    'rgba(255, 205, 86, 0.2)',
                    'rgba(75, 192, 192, 0.2)',
                    'rgba(54, 162, 235, 0.2)',
                    'rgba(153, 102, 255, 0.2)',
                    'rgba(201, 203, 207, 0.2)'
                ],
                borderColor: [
                    'rgb(255, 99, 132)',
                    'rgb(255, 159, 64)',
                    'rgb(255, 205, 86)',
                    'rgb(75, 192, 192)',
                    'rgb(54, 162, 235)',
                    'rgb(153, 102, 255)',
                    'rgb(201, 203, 207)'
                ],
            },
            {
                label: 'Number of completed tasks',
                data: [5, 0, 13, 1, 5, 0, 1],
                borderWidth: 2,
            },
        ],
    },
});
*/