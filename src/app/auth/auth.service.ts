import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Router } from "@angular/router";

import { Subject } from "rxjs";

@Injectable({
  providedIn: 'root'
})
export class AuthService {
    private token!: string | null;
    private isAuthenticated = false;
    private tokenTimer!:any;
    private authStatusListener = new Subject<boolean>();

    constructor(private http: HttpClient, private router: Router) {}

    getToken() {
        return this.token;
    }

    getIsAuth() {
        return this.isAuthenticated;
    }

    getAuthStatusListener() {
        return this.authStatusListener.asObservable();
    }

    createUser(email: string, password: string) {
        const authData = { email: email, password: password };
        return this.http.post("http://localhost:3000/api/user/signup", authData).subscribe(response => {
            console.log(response);
        });
    }

    login(email: string, password: string) {
        const authData = { email: email, password: password };
        this.http.post<{ token: string , expiresIn: number }>("http://localhost:3000/api/user/login", authData).subscribe(response => {
            const token = response.token;
            this.token = token;
            if(token) {
                const expiresInDuration = response.expiresIn;
                this.setAuthTimer(expiresInDuration);
                console.log(expiresInDuration);
                this.isAuthenticated = true;
                this.authStatusListener.next(true);
                const expirationDate = new Date(new Date().getTime() + expiresInDuration * 1000);
                this.saveAuthData(token, expirationDate);
                console.log(expirationDate);
                this.router.navigate(['/']);
                
            }
        });
    }

    autoAuthUser() {
        const authInformation = this.getAuthData();
        if(!authInformation) {
            return;
        }
        const now = new Date();
        const expiresIn = authInformation?.expirationDate.getTime()! - now.getTime();
        if(expiresIn > 0) {
            this.token = authInformation?.token!;
            this.isAuthenticated = true;
            this.setAuthTimer(expiresIn / 1000);
            this.authStatusListener.next(true);
        }
    }

    private setAuthTimer(duration: number) {
        console.log("Setting timer: " + duration);
        this.tokenTimer = setTimeout(() => {
                    this.logout();
                }, duration * 1000);
    }

    getAuthData() {
        const token = localStorage.getItem('token');
        const expirationDate = localStorage.getItem('expiration');
        if(!token || !expirationDate) {
            return;
        }
        return {
            token: token,
            expirationDate: new Date(expirationDate)
        }
    }

    logout() {
        this.token = null;
        this.isAuthenticated = false;
        this.authStatusListener.next(false);
        clearTimeout(this.tokenTimer);
        this.clearAuthData();
        this.router.navigate(['/']);
    }

    private saveAuthData(token:string, expirationDate:Date){
        localStorage.setItem('token', token);
        localStorage.setItem('expiration', expirationDate.toISOString());
    }

    private clearAuthData() {
        localStorage.removeItem('token');
        localStorage.removeItem('expiration');
    }
}