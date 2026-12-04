
const usersList = document.querySelector('#users');
const userForm = document.querySelector('#user-form');
const filterForm = document.querySelector('#filter-form');
const searchForm = document.querySelector('#search-form');

userForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(userForm);
    const userData = Object.fromEntries(formData);
    const id = userData.id;
    try {
        const responseData = id ? await updateUser(id, userData) : await createUser(userData);
        console.log(responseData);
        userForm.reset();
    } catch (e) {
        console.error(e);
    }
});
filterForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(filterForm);
    const filters = Object.fromEntries(formData);
    try {
        const users = await fetchUsersWIthFilters(filters);
        displayUsers(users);
    } catch (err) {
        console.error(err);
    }
});
searchForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(searchForm);
    const searchValue = formData.get('search');
    console.log({ searchValue })
    try {
        const users = await searchUsers(searchValue);
        displayUsers(users);
    } catch (err) {
        console.error(err);
    }
});

const debounce = (func, delay = 500) => {
    let timeout;
    return function (...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
            func.apply(this, args);
        }, delay);
    };
};

const searchInput = searchForm.querySelector('[name="search"]');
searchInput.addEventListener('keyup', debounce(
    async () => {
        if (!searchInput.value.trim()) {
            return false;
        } 
        const regex = /^[a-zA-Z0-9 ]*$/;
        if (!regex.test(searchInput.value)) {
            return false;
        }
        try {
            const users = await searchUsers(searchInput.value);
            displayUsers(users);
        } catch (err) {
            console.error(err);
        }
    }, 500
));

const createUserElement = (user) => {
    const userElement = document.createElement('li');
    userElement.textContent = `Hair color: ${user.hair.color} - ${user.firstName} ${user.lastName} - ${user.email}`;
    userElement.style.color = user.hair.color;
    const userDeleteButton = document.createElement('button');
    userDeleteButton.textContent = 'Delete';
    userDeleteButton.addEventListener('click', async () => {
        try {
            const response = await deleteUser(user.id);
            console.log('User', user.id, 'deleted', response);
            userElement.remove();
        } catch (err) {
            console.error(err);
        }
    });
    const userUpdateButton = document.createElement('button');
    userUpdateButton.textContent = 'Update';
    userUpdateButton.addEventListener('click', () => {
        userForm.querySelector('input[name="firstName"]').value = user.firstName;
        userForm.querySelector('input[name="lastName"]').value = user.lastName;
        userForm.querySelector('input[name="email"]').value = user.email;
        userForm.querySelector('input[name="id"]').value = user.id;
    });

    const showPostsButton = document.createElement('button');
    showPostsButton.textContent = 'Show posts';
    showPostsButton.addEventListener('click', async () => {
        const responseData = await fetchPosts(user.id);
        const html = responseData.length === 0
            ? 'User has 0 posts'
            : responseData.map((post) => {
                return `Title: ${post.title}<br><br>${post.body}`;
            });
        Swal.fire({
            title: 'Posts',
            html,
            icon: "success"
        });
    });

    userElement.append(userDeleteButton);
    userElement.append(userUpdateButton);
    userElement.append(showPostsButton);
    return userElement;
};
const displayUsers = (users) => {
    usersList.innerHTML = '';
    const userElements = [];
    for (const user of users) {
        const userElement = createUserElement(user);
        userElements.push(userElement);
    }
    usersList.append(...userElements);
};
const updateUser = async (id, userData) => {
    const url = `https://dummyjson.com/users/${id}`;
    const response = await axios.put(url, userData); // volat PUT
    return response.data;
};
const createUser = async (userData) => {
    const url = 'https://dummyjson.com/users/add';
    const response = await axios.post(url, userData); // volat POST
    return response.data;
};
const deleteUser = async (id) => {
    const response = await axios.delete(`https://dummyjson.com/users/${id}`);
    return response.data;
};
const fetchUsers = async () => {
    const url = `https://dummyjson.com/users`;
    const response = await axios.get(url);
    return response.data.users;
};
const fetchUsersWIthFilters = async (filters = {}) => {
    /*
    {
        'hair.color': 'Blonde',
    }
    */
    const keys = Object.keys(filters);
    let key = ''; // ??
    let value = ''; // ??
    for (const k of keys) {
        key = k;
        value = filters[k];
    }
    const url = `https://dummyjson.com/users/filter?key=${key}&value=${value}`;
    const response = await axios.get(url);
    return response.data.users;
};
const fetchPosts = async (userId) => {
    const url = `https://dummyjson.com/users/${userId}/posts`;
    const response = await axios.get(url);
    return response.data.posts;
};
const searchUsers = async (searchValue) => {
    const url = `https://dummyjson.com/users/search?q=${searchValue}`;
    const response = await axios.get(url);
    console.log(response.data.users);
    return response.data.users;
};
// IIFE = immediately invoked function expression
(async () => {
    try {
        const users = await fetchUsers();
        displayUsers(users);
    } catch (err) {
        console.error(err);
    }
})();
