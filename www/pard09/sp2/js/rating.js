export const rateDay = (day, activity) => {
    let problems = 0;
    if (day.tempMax < activity.tempMin || day.tempMax > activity.tempMax) {
        problems += 1;
    }
    if (day.wind > activity.windMax) {
        problems += 1;
    }
    if (day.rain > activity.rainMax) {
        problems += 1;
    }
    if (activity.needsSnow && day.snow === 0 && day.tempMax > 0) {
        problems += 1;
    }

    if (problems === 0) {
        return 'good';
    }
    if (problems === 1) {
        return 'ok';
    }
    return 'bad';
};

export const findBestDay = (days, activity) => {
    let bestDay = null;
    for (const day of days) {
        const isGood = rateDay(day, activity) === 'good';
        if (isGood && (bestDay === null || day.rain < bestDay.rain)) {
            bestDay = day;
        }
    }
    return bestDay;
};
