"use server";
import { cookies } from 'next/headers';
import axios from 'axios';

export async function setAuthData(jwtToken: string, cookieType: string) {
    let payloadBase64 = jwtToken.split('.')[1];
    let payload = JSON.parse(atob(payloadBase64));
    let cookiesStore = cookies();


    let expires = '';
    if (cookieType === 'longTerm') {
        let date = new Date();
        date.setTime(date.getTime() + 2 * 60 * 60 * 1000);
        expires = '; expires=' + date.toUTCString();
    }
    let options = {
        path: '/',
        expires: cookieType === 'longTerm' ? 7200 : undefined,
        // httpOnly: true,
        // secure: true,
    };


    // Configura o cookie
    try {
        (await cookiesStore).set(
            'auth',
            JSON.stringify({
                token: jwtToken,
            }),
            options
        );
        console.log('o cookie token foi setado com sucesso')
    } catch (error) {
        console.error('Error setting auth data:', error);
    }

    try {
        (await cookiesStore).set(
            'payload',
            JSON.stringify({
                payload: payload.value,
            }),
            options
        );
        console.log('o cookie payload foi setado com sucesso')
    } catch (error) {
        console.error('Error setting payload:', error);
    }



}

// export async function loginAction(data: any) {
//     try {
//         const response = await fetch('/api/auth', {
//             method: 'POST',
//             headers: {
//                 'Content-Type': 'application/json',
//             },
//             body: JSON.stringify(data),
//         });

//         console.log('chegou')
//         const { token } = await response.json();
//         const { userPayload } = await response.json();
//         // console.log(userPayload);
//         // console.log(token);
//         // if (response.ok && token) {
//         //     await setAuthData(token, 'sa');


//         // }
//         console.log('response', response);
//         return response;
//     }
//     catch (error) {
//         console.error('Error on login:', error);
//         return error;
//     }
// }