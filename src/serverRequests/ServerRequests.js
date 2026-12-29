import { fetchWithLoading, trackUpload } from './requestLoading';
// Request URL s and other Main urls for the application to communicate with server

// Request URLs and communication endpoints for server
import { ADMINISTRATOR_ROOT_URL, SERVER_URL } from './apiUrl';
export { SERVER_URL };

const CLEAN_API_URL = SERVER_URL.slice(0, -1);
const wsProtocol = CLEAN_API_URL.startsWith("https") ? "wss:" : "ws:";
const urlHost = CLEAN_API_URL.replace(/^https?:\/\//, "").split("/")[0];
export const SERVER_WEBSOCKET_URL = `${wsProtocol}//${urlHost}/controller?`;

let socket;


// call this funtion as a promise by passing only the username and password
// return true if login in
// save the ws key in cookie
function MAKE_LOGIN(username, password) {
    // You can use fetch or another method to send this data to your server
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email: username, password, 'service':'login' })
            }).then(async response => ({ ok: response.ok, data: await response.json() }))
                .then(({ ok, data }) => {
                    if (!ok || data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    }
                    else {

                        const key = data.login_key;
                        // save the mirror link login_key key in cookie
                        // console.log('key',data)
                        resolve({ key, planActive: !!data.plan_active })
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(error)
                })
        }

        catch {
            reject(new Error('Request failed due to invalid data'))

        }
    })
}
function AUTH_REQUEST(payload, { quiet = false } = {}) {
    const request = quiet ? fetch : fetchWithLoading;
    return request(ADMINISTRATOR_ROOT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(readAdministratorResponse);
}
async function readAdministratorResponse(response) {
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
        throw new Error('The server returned an unexpected response. Please try again.');
    }
    const data = await response.json();
    if (!response.ok) throw new Error(data.status_text || 'Request failed');
    return data;
}
export async function GET_FREESTREAMER_CATEGORIES(signal) {
    const response = await fetch(SERVER_URL + 'FreeStreamer/categories', { signal });
    if (!response.ok) throw new Error('Could not load FreeStreamer channels');
    const data = await response.json();
    return data.categories;
}
export const UPDATE_SCREEN = (login_key, mirror_id) =>
    AUTH_REQUEST({ service: 'UpdateScreen', login_key, mirror_id }, { quiet: true });
export const GET_SCREEN_UPDATE_STATUS = (login_key, mirror_id) =>
    AUTH_REQUEST({ service: 'GetScreenUpdateStatus', login_key, mirror_id }, { quiet: true });
export const GET_TIMELINE_THUMBNAILS = (login_key, content_ids) =>
    AUTH_REQUEST({ service: 'GetTimelineThumbnails', login_key, content_ids }, { quiet: true });
export const GET_EDITOR_VIDEO_PREVIEW = (login_key, content_id) =>
    AUTH_REQUEST({ service: 'GetEditorVideoPreview', login_key, content_id }, { quiet: true });
export const RENAME_MIRROR = (login_key, mirror_id, mirror_name) =>
    AUTH_REQUEST({ service: 'RenameMirror', login_key, mirror_id, mirror_name }, { quiet: true });
export const PAIR_MIRROR = (login_key, mirror_id, code) =>
    AUTH_REQUEST({ service: 'PairMirror', login_key, mirror_id, code }, { quiet: true });
export const LIST_QR_FOLDERS = (login_key, site_id) => AUTH_REQUEST({ service: 'ListQrFolders', login_key, site_id });
export const SAVE_QR_FOLDER = (login_key, folder, create, site_id) =>
    AUTH_REQUEST({ service: 'SaveQrFolder', login_key, folder_id: folder._id, folder, create, site_id });
export const DELETE_QR_FOLDER = (login_key, folder_id) =>
    AUTH_REQUEST({ service: 'DeleteQrFolder', login_key, folder_id });

export const GET_SITE_ANALYTICS = (login_key, site_id, period) =>
    AUTH_REQUEST({ service: 'GetSiteAnalytics', login_key, site_id, period }, { quiet: true });
export const GET_TOKEN_SCREENS = (login_key, site_id) => AUTH_REQUEST({ service: 'GetTokenScreens', login_key, site_id });
export const GET_TOKEN_SCREEN = (login_key, site_id, mirror_id) =>
    AUTH_REQUEST({ service: 'GetTokenScreen', login_key, site_id, mirror_id });
export const DELETE_TOKEN_SCREEN = (login_key, site_id, mirror_id) =>
    AUTH_REQUEST({ service: 'DeleteTokenScreen', login_key, site_id, mirror_id });
export const UPDATE_TOKEN_SCREEN = (login_key, site_id, mirror_id, settings, backgroundImage, removeBackground) => {
    const body = new FormData();
    body.append('service', 'UpdateTokenScreen');
    body.append('login_key', login_key);
    if (site_id) body.append('site_id', site_id);
    body.append('mirror_id', mirror_id);
    body.append('name', settings.name);
    body.append('description', settings.description);
    body.append('appearance', JSON.stringify(settings.appearance));
    if (backgroundImage) body.append('background_image', backgroundImage);
    if (removeBackground) body.append('remove_background', 'true');
    return fetchWithLoading(ADMINISTRATOR_ROOT_URL, { method: 'POST', body }).then(readAdministratorResponse);
};
export const SAVE_TOKEN_TEMPLATE = (login_key, template) =>
    AUTH_REQUEST({ ...template, service: 'SaveTokenTemplate', login_key });
export const ADD_TOKEN_SCREEN = (login_key, screen) =>
    AUTH_REQUEST({ ...screen, service: 'AddTokenScreen', login_key });
export const UPDATE_TOKEN_NUMBER = (login_key, mirror_id, action, number) =>
    AUTH_REQUEST({ service: 'UpdateTokenNumber', login_key, mirror_id, action, number });

export const GET_GOOGLE_LOGIN_CONFIG = () => AUTH_REQUEST({ service: 'GetGoogleLoginConfig' }, { quiet: true });
export const MAKE_GOOGLE_LOGIN = credential => AUTH_REQUEST({ service: 'LoginWithGoogle', credential });
export const REQUEST_EMAIL_OTP = (email, purpose) => AUTH_REQUEST({ service: 'request_otp', email, purpose });
export const RESET_PASSWORD = (email, otp, password) => AUTH_REQUEST({ service: 'reset_password', email, otp, password });
export const CHECK_PLAN = (login_key) => AUTH_REQUEST({ service: 'check_plan', login_key }, { quiet: true });
export const GET_SUBSCRIPTION_DETAILS = (login_key) => fetchWithLoading(`${SERVER_URL}Billing`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ service: 'get_subscription', login_key }),
}).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.status_text || 'Could not load subscription details.');
    return data;
});
export const GET_PLAN_DETAILS = (country_code, country_name) => fetchWithLoading(`${SERVER_URL}Billing`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ service: 'get_plan', country_code, country_name }),
}).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.status_text || 'Could not load plan details.');
    return data;
});
export const CONVERT_CURRENCY = (country_code, country_name) => fetchWithLoading(`${SERVER_URL}Billing`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ service: 'convert_currency', country_code, country_name }),
}).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.status_text || 'Could not convert currency.');
    return data;
});
function MAKE_REGISTER(username, password, email, contact, profile_image_url, address_line_1, address_line_2, address_line_3, otp) {
    // 'username', 'password', 'email_id', 'profile_image_url', 'contact', 'address_line_1', 'address_line_2', 'address_line_3'
    // You can use fetch or another method to send this data to your server
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(
                    {
                        'service':'register',
                        otp,
                        'username': username,
                        'password': password,
                        'email': email,
                        'contact': contact,
                        'profile_image_url': profile_image_url,
                        'address_line_1': address_line_1,
                        'address_line_2': address_line_2,
                        'address_line_3': address_line_3,
                    })
            }).then(async response => ({ ok: response.ok, data: await response.json() }))
                .then(({ ok, data }) => {
                    if (!ok || data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Request failed'))
                    }
                    else {
                        resolve(data)
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(error)
                })
        }

        catch {
            reject(new Error('Request failed due to invalid data'))

        }
    })
}
function ESTABLISH_WEBSOCKET_CONNECTION() {
    //     Here are the possible values for readyState:

    // 0: CONNECTING – The connection is not yet open.
    // 1: OPEN – The connection is open and ready to communicate.
    // 2: CLOSING – The connection is in the process of closing.
    // 3: CLOSED – The connection is closed or could not be opened.
    return new Promise((resolve, reject) => {
        // get the websocket mirrorlink key from the brower cookie
        const key = document.cookie
        if (key) {


            socket = new WebSocket(SERVER_WEBSOCKET_URL + `key=${key}`);

            // Listen for the connection to be established
            socket.onopen = function () {
                console.log('MirrorLink Server Socket connected');
                resolve(true)
            };

            // Listen for messages from the server
            socket.onmessage = function (event) {
                const data = JSON.parse(event.data);
                //   console.log('Message from server:', data);
            };

            socket.onclose = (e) => {
                console.log('MirrorLink Server Socet DisConnected!', e)
                reject(new Error('Request failed due to invalid data'))
            }

        }
    })
}

function GET_AVAILABLE_SITES(login_key) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    'service': 'GetMySites',
                    'login_key': login_key || 'adminpassword'
                })
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    } else {
                        resolve(data)
                    }
                }).catch((error) => {
                    console.error("GET_AVAILABLE_SITES fetch error:", error)
                    reject(new Error('Request failed due to invalid data'))
                })
        }
        catch (e) {
            reject(e)
        }
    })
}

function GET_AVAILABLE_MIRRORS_ON_SITE(login_key , site_id ) {

    console.log("site_id",site_id )

    return new Promise((resolve, reject) => {

        let data = {
            
                "service": "GetMySiteMirrors",
                "site_id":site_id,
                'login_key':login_key
            
        }
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data
                  )
            }).then(response => response.json())
                .then((data) => {
                    console.log(data)
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    }
                    else {
                        // console.log(data.data)
                        resolve(data)
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(new Error('Request failed due to invalid data'))
                })
        }
        catch {
            reject(new Error('Request failed due to invalid data'))
        }
    })
}

function GET_ALL_CONTENTS(login_key) {
    return AUTH_REQUEST({ service: 'GetMyContents', login_key }).then(result => {
        if (!Array.isArray(result.data)) throw new Error('Invalid content library response');
        return result;
    });
}

function GET_AVAILABLE_CONTENTS_ON_SITE(login_key, mirror_id) {
    return AUTH_REQUEST({ service: 'GetContentsForThisMirror', login_key, mirror_id });
}

function GET_MIRROR(login_key, mirror_id) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(
                    {
                        'service': 'GetMirrorDetails',
                        'login_key':login_key,
                        'mirror_id':mirror_id,
                    })
            }).then(response => response.json())
                .then((data) => {
                    console.log(data)
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    }
                    else {
                        // console.log(data.data)
                        resolve(data)
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(new Error('Request failed due to invalid data'))
                })
        }
        catch {
            reject(new Error('Request failed due to invalid data'))
        }
    })
}

function GET_ALL_MIRRORS(login_key) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(
                    {
                        'service': 'GetMyMirrors',
                        'login_key':login_key,
                    })
            }).then(response => response.json())
                .then((data) => {
                    console.log(data)
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    }
                    else {
                        // console.log(data.data)
                        resolve(data)
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(new Error('Request failed due to invalid data'))
                })
        }
        catch {
            reject(new Error('Request failed due to invalid data'))
        }
    })
}

function GET_ALL_UNASSIGNED_MIRRORS(login_key) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(
                    {
                        'service': 'GetMyUnassignedMirrors',
                        'login_key':login_key,
                    })
            }).then(response => response.json())
                .then((data) => {
                    console.log(data)
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    }
                    else {
                        // console.log(data.data)
                        resolve(data)
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(new Error('Request failed due to invalid data'))
                })
        }
        catch {
            reject(new Error('Request failed due to invalid data'))
        }
    })
}



function GET_CONTENT_DETAILS(login_key, content_id){
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    "service": "GetContentDetails",
                    "content_id": content_id,
                    "login_key":login_key,
                })
            }).then(response => response.json())
                .then((data) => {
                    // console.log(data)
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    }
                    else {
                        // console.log(data.data)
                        resolve(data)
                    }
                }).catch((error) => {
                    console.log(error)
                    reject(new Error('Request failed due to invalid data'))
                })
        }
        catch {
            reject(new Error('Request failed due to invalid data'))
        }
       
    })
}

function ADD_SITE_IN_ACCOUNT(login_key, sitename, site_description) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    "service": "AddSite",
                    "site_name": sitename,
                    "site_description": site_description || '',
                    "login_key": login_key || 'adminpassword',
                })
            }).then(response => {
                if (!response.ok) {
                    return response.json().then(errData => {
                        throw new Error(errData.status_text || `HTTP error ${response.status}`);
                    }).catch(() => {
                        throw new Error(`HTTP error ${response.status}`);
                    });
                }
                return response.json();
            }).then((data) => {
                if (data.status_code && data.status_code >= 400) {
                    reject(new Error(data.status_text || 'Request failed'));
                } else {
                    resolve(data);
                }
            }).catch((error) => {
                console.error("ADD_SITE_IN_ACCOUNT error:", error);
                reject(error);
            });
        } catch (e) {
            reject(e);
        }
    });
}
function UPDATE_SITE(login_key, site_id, sitename, site_description) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    "service": "UpdateSite",
                    "site_id": site_id,
                    "site_name": sitename,
                    "site_description": site_description || '',
                    "login_key": login_key || 'adminpassword',
                })
            }).then(response => {
                if (!response.ok) {
                    return response.json().then(errData => {
                        throw new Error(errData.status_text || `HTTP error ${response.status}`);
                    }).catch(() => {
                        throw new Error(`HTTP error ${response.status}`);
                    });
                }
                return response.json();
            }).then((data) => {
                if (data.status_code && data.status_code >= 400) {
                    reject(new Error(data.status_text || 'Request failed'));
                } else {
                    resolve(data);
                }
            }).catch((error) => {
                console.error("UPDATE_SITE error:", error);
                reject(error);
            });
        } catch (e) {
            reject(e);
        }
    });
}

function CREATE_MIRROR(login_key, name, description, username, password, height, width, site_id = null) {

    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "AddMirror",
            "mirror_name": name,
            "mirror_description": description,
            "username": username,
            "password": password,
            "width": width,
            "login_key": login_key,
            "height": height,
            "contents": []
        }

        if (site_id) {
            request_data["site_id"] = site_id;
        }
        
    
            try {
                fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(request_data)
                }).then(response => response.json())
                    .then((data) => {
                        // console.log(data)
                        if (data.status_code == 401) {
                            reject(new Error('Request failed due to invalid data'))
                        }
                        else {
                            console.log(data.data)
                            resolve()
                        }
                    }).catch((error) => {
                        console.log(error)
                        reject(new Error('Request failed due to invalid data'))
                    })
            }
            catch {
                reject(new Error('Request failed due to invalid data'))
            }
           
       
    })
}

function CREATE_CONTENT(login_key, content_title, content_description, content, mirror_id = null, duration = null, width = null, height = null, onProgress = null, screenLibraryOnly = false) {

    return trackUpload(reportUpload => new Promise((resolve, reject) => {

        const reader = new FileReader();

        reader.onerror = function (err) {
            console.error("FileReader error:", err);
            reject(new Error('Failed to read file for upload'));
        };
        reader.onabort = () => reject(new Error('Upload aborted'));

        if (onProgress && typeof onProgress === 'function') {
            reader.onprogress = function (e) {
                if (e.lengthComputable) {
                    // File reading is the first 15% of the overall process
                    const readPercent = Math.round((e.loaded / e.total) * 15);
                    onProgress(readPercent);
                }
            };
        }

        reader.onload = function (event) {
            const fileData = event.target.result;
            
            // Extract accurate file extension
            let fileExtension = 'jpg';
            if (content.name && content.name.includes('.')) {
                fileExtension = content.name.split('.').pop().toLowerCase();
            } else if (content.type && content.type.includes('/')) {
                fileExtension = content.type.split('/')[1].toLowerCase();
            }

            if (fileExtension === 'quicktime') fileExtension = 'mov';
            console.log("Uploading media:", content.name, "Format:", fileExtension, "Size:", (content.size / 1024 / 1024).toFixed(2), "MB");

            const request_data = {
                "service": "AddContent",
                "content_title": content_title,
                "content_description": content_description,
                "content": fileData,
                "login_key": login_key,
                "file_extention": fileExtension,
            };

            if (mirror_id) {
                request_data["mirror_id"] = mirror_id;
                if (screenLibraryOnly) request_data.screen_library_only = true;
            }
            if (duration) {
                request_data["duration"] = duration;
            }
            if (width !== null && width !== undefined) {
                request_data["width"] = width;
            }
            if (height !== null && height !== undefined) {
                request_data["height"] = height;
            }

            const xhr = new XMLHttpRequest();
            xhr.open('POST', ADMINISTRATOR_ROOT_URL, true);
            xhr.setRequestHeader('Content-Type', 'application/json');

            if (xhr.upload) {
                xhr.upload.onprogress = function (e) {
                    if (e.lengthComputable) {
                        const fraction = e.total > 0 ? e.loaded / e.total : 0;
                        reportUpload('uploading', Math.min(100, Math.floor(fraction * 100)));
                        if (typeof onProgress === 'function') {
                            onProgress(15 + Math.round(fraction * 83));
                        }
                    }
                };
                xhr.upload.onload = () => {
                    reportUpload('processing', 100);
                    if (typeof onProgress === 'function') onProgress(99);
                };
            }

            xhr.onload = function () {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const data = JSON.parse(xhr.responseText);
                        if (data.status_code === 400 || data.status_code === 401 || data.status_code === 403) {
                            reject(new Error(data.status_text || 'Request failed due to invalid data'));
                        } else {
                            if (onProgress && typeof onProgress === 'function') {
                                onProgress(100);
                            }
                            resolve(data);
                        }
                    } catch (parseErr) {
                        reject(new Error('Invalid response from server'));
                    }
                } else {
                    let errMsg = `Upload server error HTTP ${xhr.status}`;
                    try {
                        const data = JSON.parse(xhr.responseText);
                        if (data.status_text) errMsg = data.status_text;
                    } catch (_) {}
                    reject(new Error(errMsg));
                }
            };

            xhr.onerror = function () {
                reject(new Error('Network error during upload'));
            };

            xhr.onabort = function () {
                reject(new Error('Upload aborted'));
            };

            try {
                const body = JSON.stringify(request_data);
                reportUpload('uploading');
                xhr.send(body);
            } catch (error) {
                reject(error);
            }
        };

        reader.readAsDataURL(content);
    }));
}

function DELETE_MIRROR(login_key,mirror_id) {

    return new Promise((resolve, reject) => {
            const request_data = {
                "service": "DeleteMirror",
                "mirror_id": mirror_id,
                "login_key":login_key
            }
            try {
                fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(request_data)
                }).then(async response => ({ ok: response.ok, data: await response.json() }))
                    .then(({ ok, data }) => {
                        if (!ok) reject(new Error(data.status_text || 'Could not delete mirror'))
                        else resolve(data)
                    }).catch((error) => {
                        console.log(error)
                        reject(error)
                    })
            }
            catch {
                reject(new Error('Request failed due to invalid data'))
            }
        })
}

function SET_MIRROR_ACTIVE_STATUS(login_key, mirror_id, is_active) {
    return fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ service: 'SetMirrorActiveStatus', login_key, mirror_id, is_active })
    }).then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.status_text || 'Could not update mirror status');
        return data;
    });
}
function DELETE_SITE(login_key,site_id) {

    return new Promise((resolve, reject) => {
            const request_data = {
                "service": "DeleteSite",
                "site_id": site_id,
                "login_key":login_key
            }
            try {
                fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(request_data)
                }).then(response => response.json())
                    .then((data) => {
                        // console.log(data)
                        if (data.status_code == 401) {
                            reject(new Error('Request failed due to invalid data'))
                        }
                        else {
                            // console.log(data.data)
                            resolve()
                        }
                    }).catch((error) => {
                        console.log(error)
                        reject(new Error('Request failed due to invalid data'))
                    })
            }
            catch {
                reject(new Error('Request failed due to invalid data'))
            }
        })
}
function DELETE_CONTENT(login_key,content_id) {

    return new Promise((resolve, reject) => {
            const request_data = {
                "service": "DeleteContent",
                "content_id": content_id,
                "login_key":login_key
            }
            try {
                fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(request_data)
                }).then(response => response.json())
                    .then((data) => {
                        // console.log(data)
                        if (data.status_code == 401) {
                            reject(new Error('Request failed due to invalid data'))
                        }
                        else {
                            // console.log(data.data)
                            resolve()
                        }
                    }).catch((error) => {
                        console.log(error)
                        reject(new Error('Request failed due to invalid data'))
                    })
            }
            catch {
                reject(new Error('Request failed due to invalid data'))
            }
        })
}

function ASSIGN_MIRROR_TO_SITE(login_key,mirrors,site_id) {

    console.log(site_id,)

    return new Promise((resolve, reject) => {
            const request_data = {
                "service": "AssignMirrorToSite",
                "mirrors": mirrors,
                "site_id":site_id,
                "login_key":login_key
            }
            try {
                fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(request_data)
                }).then(response => response.json())
                    .then((data) => {
                        // console.log(data)
                        if (data.status_code == 401) {
                            reject(new Error('Request failed due to invalid data'))
                        }
                        else {
                            // console.log(data.data)
                            resolve()
                        }
                    }).catch((error) => {
                        console.log(error)
                        reject(new Error('Request failed due to invalid data'))
                    })
            }
            catch {
                reject(new Error('Request failed due to invalid data'))
            }
        })
}

function ASSIGN_CONTENT_TO_MIRROR(login_key, content_ids, mirror_id, timeslot_ids = ['default'], insert_index = null) {
    return new Promise((resolve, reject) => {
        const slot_ids = Array.isArray(timeslot_ids) ? timeslot_ids : [timeslot_ids]
        const request_data = {
            "service": "AssignContentToMirror",
            "content_ids": content_ids,
            "mirror_id": mirror_id,
            "timeslot_ids": slot_ids,
            "timeslot_id": slot_ids[0] || 'default',
            "login_key": login_key
        }
        if (insert_index !== null && insert_index !== undefined) {
            request_data.insert_index = insert_index
        }
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code == 401) {
                        reject(new Error('Request failed due to invalid data'))
                    } else if (data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to assign content'))
                    } else {
                        resolve(data)
                    }
                }).catch((error) => {
                    reject(error)
                })
        }
        catch (e) {
            reject(e)
        }
    })
}

function SAVE_TIMESLOT(login_key, mirror_id, timeslot) {
    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "SaveTimeslot",
            "mirror_id": mirror_id,
            "timeslot": timeslot,
            "login_key": login_key
        }
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to save timeslot'))
                    } else {
                        resolve(data)
                    }
                }).catch(reject)
        } catch (e) { reject(e) }
    })
}

function DELETE_TIMESLOT(login_key, mirror_id, timeslot_id) {
    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "DeleteTimeslot",
            "mirror_id": mirror_id,
            "timeslot_id": timeslot_id,
            "login_key": login_key
        }
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to delete timeslot'))
                    } else {
                        resolve(data)
                    }
                }).catch(reject)
        } catch (e) { reject(e) }
    })
}

function UPDATE_TIMESLOT_ORDER(login_key, mirror_id, timeslot_id, ordered_content_ids) {
    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "UpdateTimeslotContentsOrder",
            "mirror_id": mirror_id,
            "timeslot_id": timeslot_id,
            "ordered_content_ids": ordered_content_ids,
            "login_key": login_key
        }
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to update timeslot order'))
                    } else {
                        resolve(data)
                    }
                }).catch(reject)
        } catch (e) { reject(e) }
    })
}

function UPDATE_MIRROR_TIMEZONE(login_key, mirror_id, timezone) {
    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "UpdateMirrorTimezone",
            "mirror_id": mirror_id,
            "timezone": timezone,
            "login_key": login_key
        }
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to update timezone'))
                    } else {
                        resolve(data)
                    }
                }).catch(reject)
        } catch (e) { reject(e) }
    })
}

const MENU_REQUEST = (payload) => fetchWithLoading(ADMINISTRATOR_ROOT_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.status_text || 'Menu request failed'); return d; });
export const GET_MENU_TEMPLATES = (login_key) => MENU_REQUEST({ service: 'GetMenuTemplates', login_key });
export const GET_MENUS = (login_key) => MENU_REQUEST({ service: 'GetMenus', login_key });
export const SAVE_MENU = (login_key, menu_id, template_id, data, custom_template) => MENU_REQUEST({ service: 'SaveMenu', login_key, menu_id, template_id, data, custom_template });
export const SAVE_MENU_TEMPLATE = (login_key, template) => MENU_REQUEST({ service: 'SaveMenuTemplate', login_key, template });
export const DELETE_MENU_TEMPLATE = (login_key, template_id) => MENU_REQUEST({ service: 'DeleteMenuTemplate', login_key, template_id });
export const DELETE_MENU = (login_key, menu_id) => MENU_REQUEST({ service: 'DeleteMenu', login_key, menu_id });

function REMOVE_CONTENT_FROM_MIRROR(login_key, content_id, mirror_id) {
    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "RemoveContentFromMirror",
            "content_id": content_id,
            "mirror_id": mirror_id,
            "login_key": login_key || 'adminpassword'
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code === 401) {
                        reject(new Error('Request failed due to invalid credentials'));
                    } else if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to remove content from mirror'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("RemoveContentFromMirror error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function REFRESH_MIRROR_CONTENTS(login_key, mirror_id) {
    return new Promise((resolve, reject) => {
        let request_data = {
            'login_key': login_key || 'adminpassword',
            'mirror_id': mirror_id,
            'service': 'RefreshMirror'
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to send refresh signal to mirror'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("RefreshMirror error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function UPDATE_MIRROR_PLAYLIST_ORDER(login_key, mirror_id, ordered_content_ids) {
    return new Promise((resolve, reject) => {
        let request_data = {
            'login_key': login_key || 'adminpassword',
            'mirror_id': mirror_id,
            'ordered_content_ids': ordered_content_ids,
            'service': 'UpdateMirrorPlaylistOrder'
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to update playlist order'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("UpdateMirrorPlaylistOrder error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function CONTROL_PLAYBACK(login_key, mirror_id, action = 'toggle') {
    return new Promise((resolve, reject) => {
        let request_data = {
            'login_key': login_key || 'adminpassword',
            'mirror_id': mirror_id,
            'action': action,
            'service': 'ControlPlayback'
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to control playback'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("ControlPlayback error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function GET_MIRROR_LIVE_STATUS(login_key, mirror_id) {
    return new Promise((resolve, reject) => {
        let request_data = {
            'login_key': login_key || 'adminpassword',
            'mirror_id': mirror_id,
            'service': 'GetMirrorLiveStatus'
        };
        try {
            fetch(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to get mirror live status'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("GetMirrorLiveStatus error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function SYNC_CONNECTED_MIRRORS(login_key, mirror_id, index, content_id) {
    return new Promise((resolve, reject) => {
        let request_data = {
            'login_key': login_key || 'adminpassword',
            'mirror_id': mirror_id,
            'index': index,
            'content_id': content_id,
            'service': 'SyncConnectedMirrors'
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to sync mirrors'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("SyncConnectedMirrors error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function TOGGLE_CONTENT_STATUS_ON_MIRROR(login_key, mirror_id, content_id, is_active) {
    return new Promise((resolve, reject) => {
        let request_data = {
            'login_key': login_key || 'adminpassword',
            'mirror_id': mirror_id,
            'content_id': content_id,
            'is_active': is_active,
            'service': 'ToggleContentStatusOnMirror'
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to update content status'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("ToggleContentStatusOnMirror error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}


function UPDATE_PHOTO_SPEED(login_key, mirror_id, photo_duration, content_id = null, duration = null) {
    return new Promise((resolve, reject) => {
        const request_data = {
            "service": "UpdatePhotoSpeed",
            "login_key": login_key,
            "mirror_id": mirror_id,
            "photo_duration": photo_duration,
            "content_id": content_id,
            "duration": duration
        };
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(request_data)
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to update photo speed'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("UpdatePhotoSpeed error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}

function UPDATE_MIRROR_TRANSITIONS(login_key, mirror_id, transitions) {
    return new Promise((resolve, reject) => {
        try {
            fetchWithLoading(ADMINISTRATOR_ROOT_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    service: 'UpdateMirrorTransitions',
                    login_key: login_key || 'adminpassword',
                    mirror_id: mirror_id,
                    transitions: transitions
                })
            }).then(response => response.json())
                .then((data) => {
                    if (data.status_code && data.status_code >= 400) {
                        reject(new Error(data.status_text || 'Failed to update transitions'));
                    } else {
                        resolve(data);
                    }
                }).catch((error) => {
                    console.error("UpdateMirrorTransitions error:", error);
                    reject(error);
                });
        } catch (e) {
            reject(e);
        }
    });
}

export {
    MAKE_LOGIN,
    ESTABLISH_WEBSOCKET_CONNECTION,
    GET_AVAILABLE_SITES,
    GET_AVAILABLE_MIRRORS_ON_SITE,
    ADD_SITE_IN_ACCOUNT,
    UPDATE_SITE,
    CREATE_MIRROR,
    GET_AVAILABLE_CONTENTS_ON_SITE,
    CREATE_CONTENT,
    MAKE_REGISTER,
    GET_CONTENT_DETAILS,GET_MIRROR,
    DELETE_CONTENT,
    DELETE_MIRROR,
    SET_MIRROR_ACTIVE_STATUS,
    DELETE_SITE,
    GET_ALL_MIRRORS,ASSIGN_MIRROR_TO_SITE,
    GET_ALL_UNASSIGNED_MIRRORS,
    GET_ALL_CONTENTS,
    ASSIGN_CONTENT_TO_MIRROR,
    REMOVE_CONTENT_FROM_MIRROR,
    REFRESH_MIRROR_CONTENTS,
    UPDATE_MIRROR_PLAYLIST_ORDER,
    CONTROL_PLAYBACK,
    GET_MIRROR_LIVE_STATUS,
    SYNC_CONNECTED_MIRRORS,
    TOGGLE_CONTENT_STATUS_ON_MIRROR,
    UPDATE_PHOTO_SPEED,
    SAVE_TIMESLOT,
    DELETE_TIMESLOT,
    UPDATE_TIMESLOT_ORDER,
    UPDATE_MIRROR_TIMEZONE,
    UPDATE_MIRROR_TRANSITIONS
}
