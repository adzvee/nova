// "Need ideas?" Picked from what people really track: the most-used habits in two habit apps' own 2026 figures, YouGov's resolutions poll,
// and published monthly lists. Exercise is weekly because weekly targets last longer than daily ones, and the daily habits people
// drop after a day (running, push-ups, morning stretches) are left out. Each page only ever shows its own.
export type DailyIdea = [text: string, drawing: string, label?: string]
export const DAILY: Record<'am' | 'day' | 'pm', DailyIdea[]> = {
  am: [['Drink a glass of water', 'cup'], ['Take my vitamins', 'supps', 'Vitamins'], ['Make my bed', 'room'], ['Brush my teeth', 'teeth', 'Teeth'], ['Skincare', 'face']],
  day: [['Walk 20 minutes', 'outside', 'Walk'], ['Eat vegetables', 'bowl', 'Vegetables'], ['Study 30 minutes', 'book', 'Study'], ['Practise a language 10 minutes', 'speech', 'Language'], ['Text or call someone', 'call', 'Call']],
  pm: [['Tidy for 10 minutes', 'broom', 'Tidy'], ['Wash the dishes', 'dishes', 'Dishes'], ['Plan tomorrow', 'list'], ['Write in my journal', 'pen', 'Journal'], ['No phone in bed', 'phone'], ['In bed by 11', 'moon']],
}
// Limits: what people most want to cut down on in 2026 surveys (ordering food, alcohol, social media, fast food). Anytime: what people keep running lists of.
export const IDEAS: Record<'week' | 'month' | 'any' | 'limit', string[]> = {
  week: ['Work out 3 times', 'Do 50,000 steps', 'Cook at home 4 times', 'Have a no-spend day', 'Have a date night'],
  month: ['Save 100', 'Try a new recipe', 'Try a new café', 'Finish a book', 'Clear out my wardrobe', 'Plan a night out with friends', 'Go on a solo date', 'Cancel a subscription I don’t use'],
  any: ['Films I watch', 'New restaurants', 'Things I do for the first time', 'Concerts', 'New words I learn', 'Big wins'],
  limit: ['At most 2 takeaways a week', 'At most 4 drinks a month', 'At most 7 hours of social media a week', 'At most 2 fast food meals a month'],
}
