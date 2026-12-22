const search = document.querySelector('#search_button');
const url = document.querySelector('#url');
const email = document.querySelector('#email');
const phone = document.querySelector('#phone');
const form = document.querySelector('#form');
const history = document.querySelector('#history');
const api = document.querySelector('#api');
const results = document.querySelector('#results_window')
const screenshot = document.querySelector('#screenshot')
const input_value = document.getElementById('form');



//states of urls, email a phone number
let url_on = 1;
let email_on = 0;
let phone_on = 0;

//hidden elements, till "search" button
results.setAttribute("hidden", true);


search.addEventListener('click', () => {
    console.log('hii,,,,,,,,,,,,,,');

    //after SEARCH elements showing up --> hidden = 0
    results.setAttribute("hidden", false)
    console.log(results)
    console.log(form.value)
    console.log(form.getAttribute('pattern'))
    


});


url.addEventListener('click', () => {
    form.value = '';
    url_on = 1;
    email_on = 0;
    phone_on = 0;
    console.log(url_on);
    form.setAttribute("placeholder", "type URL address");
    //pattern not working
    form.focus();
    form.setAttribute("pattern", "(http://|https://|www\\.)?([a-zA-Z0-9\\-]{1,}\\.)+([a-zA-Z0-9]{2,})(\\/[a-zA-Z0-9]{1,})?");
    console.log(form)
    

});

///^(?:https?:\/\/)?(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[\p{L}]{2,}(?::(?:[1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5]))?(?:\/[^\s<>"'`]*)?$/iu
//"([Hh][Tt][Tt][Pp][Ss]?:\/\/)?(?:(?:[a-zA-Z\u00a1-\uffff0-9]+-?)*[a-zA-Z\u00a1-\uffff0-9]+)(?:\.(?:[a-zA-Z\u00a1-\uffff0-9]+-?)*[a-zA-Z\u00a1-\uffff0-9]+)*(?:\.(?:[a-zA-Z\u00a1-\uffff]{2,}))(?::\d{2,5})?(?:\/[^\s]*)?"

email.addEventListener('click', () => {
    form.value = '';
    url_on = 0;
    email_on = 1;
    phone_on = 0;
    form.setAttribute("placeholder", "type email address");
    form.focus();
    form.setAttribute("pattern", "([a-zA-Z0-9\\-]{1,})");
    console.log(form.value)


});

function validateForm() {
    const url_input = document.getElementById()
}

phone.addEventListener('click', () => {
    form.value = '';
    url_on = 0;
    email_on = 0;
    phone_on = 1;
    form.setAttribute("placeholder", "type phone number");
    form.focus();
    form.setAttribute("type", "tel");

});

form.addEventListener('submit', () => {
    console.log(input_value)
});

//axios, volanie api
history.addEventListener('click', () => {
});

api.addEventListener('click', () => {

});



