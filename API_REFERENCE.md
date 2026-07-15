# API Reference - Social Media App

## Base URL

- Base API: https://be-social-media-api-production.up.railway.app/api
- Swagger docs: https://be-social-media-api-production.up.railway.app/api-swagger/
- Authentication: Bearer token

## General Response Format

Semua endpoint cenderung mengembalikan format payload seperti:

```json
{
  "success": true,
  "message": "OK",
  "data": {}
}
```

Untuk endpoint list, biasanya data berada di dalam field seperti:

- `data.posts`
- `data.users`
- `data.comments`
- `data.followers`
- `data.following`

## Authentication

### 1) Register

- Endpoint: `POST /api/auth/register`
- Digunakan untuk layar Register.
- Biasanya menerima data user seperti nama, username, email, password.
- Setelah berhasil, frontend biasanya menyimpan token dari response dan langsung redirect ke timeline.

### 2) Login

- Endpoint: `POST /api/auth/login`
- Digunakan untuk layar Login.
- Biasanya menerima email/username dan password.
- Response biasanya berisi token dan data user.

### Auth Header

Gunakan header berikut untuk endpoint yang membutuhkan login:

```http
Authorization: Bearer <token>
```

> Endpoint yang bersifat pribadi seperti `/api/me`, `/api/feed`, dan endpoint post/comment/follow/save akan mengembalikan `401 Unauthorized` jika token tidak dikirim.

---

## My Profile

### 3) Get my profile

- Endpoint: `GET /api/me`
- Digunakan untuk layar My Profile.
- Mengembalikan data profil user aktif dan quick stats.

### 4) Update profile

- Endpoint: `PATCH /api/me`
- Digunakan untuk layar Update Profile.
- Endpoint ini mendukung update profil dasar dan juga upload avatar.
- Untuk upload avatar, kemungkinan memakai `multipart/form-data`.

### 5) My posts

- Endpoint: `GET /api/me/posts`
- Digunakan untuk menampilkan daftar postingan user yang sedang login.

### 6) My liked posts

- Endpoint: `GET /api/me/likes`
- Digunakan untuk menampilkan post yang disukai user saat ini.

### 7) My saved posts

- Endpoint: `GET /api/me/saved`
- Digunakan untuk menampilkan post yang disimpan user saat ini.

### 8) My followers / following

- Endpoint: `GET /api/me/followers`
- Endpoint: `GET /api/me/following`

---

## Users

### 9) Search users

- Endpoint: `GET /api/users/search?q=keyword`
- Digunakan untuk layar Search.
- Response contoh:

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "users": [
      {
        "id": 98,
        "username": "aaaaaa",
        "name": "aaa",
        "avatarUrl": null,
        "isFollowedByMe": false
      }
    ]
  }
}
```

### 10) Public profile by username

- Endpoint: `GET /api/users/:username`
- Digunakan untuk layar Friends Profile.

### 11) User posts

- Endpoint: `GET /api/users/:username/posts`

### 12) User liked posts

- Endpoint: `GET /api/users/:username/likes`

### 13) Followers / following of a user

- Endpoint: `GET /api/users/:username/followers`
- Endpoint: `GET /api/users/:username/following`

---

## Posts

### 14) Explore posts

- Endpoint: `GET /api/posts`
- Digunakan untuk menampilkan daftar post di halaman explore / feed utama.
- Response contoh dari API aktual:

```json
{
  "success": true,
  "message": "OK",
  "data": {
    "posts": [
      {
        "id": 270,
        "imageUrl": "https://.../posts/xxx.png",
        "caption": "Hello world!",
        "createdAt": "2026-07-11T04:01:20.288Z",
        "author": {
          "id": 178,
          "username": "tonogw",
          "name": "Tono W",
          "avatarUrl": "https://..."
        },
        "likeCount": 0,
        "commentCount": 2,
        "likedByMe": false
      }
    ]
  }
}
```

### 15) Create post

- Endpoint: `POST /api/posts`
- Digunakan untuk layar Add Post.
- Biasanya menerima `image` dan `caption`.
- Karena endpoint upload gambar, frontend sebaiknya mengirim data dengan `FormData`.

### 16) Detail post

- Endpoint: `GET /api/posts/:id`

### 17) Delete post

- Endpoint: `DELETE /api/posts/:id`
- Hanya bisa dilakukan oleh pemilik post.

---

## Feed / Timeline

### 18) Timeline posts

- Endpoint: `GET /api/feed`
- Digunakan untuk layar Timeline.
- Endpoint ini biasanya menampilkan postingan dari user itu sendiri dan yang diikuti.
- Endpoint ini memerlukan token.

> Saat request tanpa token, endpoint ini mengembalikan `401 Unauthorized`.

---

## Likes

### 19) Like post

- Endpoint: `POST /api/posts/:id/like`
- Idempotent, artinya kalau dipanggil berkali-kali tetap aman.

### 20) Unlike post

- Endpoint: `DELETE /api/posts/:id/like`

### 21) List users who liked a post

- Endpoint: `GET /api/posts/:id/likes`

---

## Comments

### 22) List comments of a post

- Endpoint: `GET /api/posts/:id/comments`
- Digunakan untuk layar Comment.

### 23) Add comment

- Endpoint: `POST /api/posts/:id/comments`
- Biasanya menerima text comment.

### 24) Delete comment

- Endpoint: `DELETE /api/comments/:id`

---

## Follow / Unfollow

### 25) Follow user

- Endpoint: `POST /api/follow/:username`
- Catatan: dokumentasi landing page kadang menampilkan route `/api/follows/:username`; perlu dicek konsistensinya saat implementasi.

### 26) Unfollow user

- Endpoint: `DELETE /api/follow/:username`

---

## Saves / Bookmarks

### 27) Save post

- Endpoint: `POST /api/posts/:id/save`

### 28) Unsave post

- Endpoint: `DELETE /api/posts/:id/save`

### 29) My saved posts

- Endpoint: `GET /api/me/saved`

---

## Mapping ke Figma

Berdasarkan desain yang Anda sebutkan, mapping API-nya adalah:

- Login → `POST /api/auth/login`
- Register → `POST /api/auth/register`
- Timeline → `GET /api/feed` dan `GET /api/posts`
- Search → `GET /api/users/search`
- Comment → `GET /api/posts/:id/comments`, `POST /api/posts/:id/comments`, `DELETE /api/comments/:id`
- My Profile → `GET /api/me`, `GET /api/me/posts`, `GET /api/me/likes`, `GET /api/me/saved`
- Add Post → `POST /api/posts`
- Update Profile → `PATCH /api/me`
- Friends Profile → `GET /api/users/:username`, `GET /api/users/:username/posts`, `POST /api/follow/:username`

---

## Frontend Notes

- Simpan token hasil login/register di localStorage atau sessionStorage.
- Semua request yang memerlukan auth harus menyertakan `Authorization: Bearer <token>`.
- Saat menerima `401 Unauthorized`, arahkan user kembali ke Login.
- Untuk screen Add Post, gunakan `FormData` agar file gambar bisa terupload.
- Untuk screen Search, gunakan query param `q`.
- Untuk screen Timeline dan Home Feed, gunakan endpoint `GET /api/feed` sebagai sumber utama karena lebih relevan dengan pengalaman sosial media.
- Untuk layar postingan yang punya like/comment, gunakan field `likeCount`, `commentCount`, `likedByMe` dari response post.

---

## Catatan Penting

- API ini sudah menyediakan endpoint yang cukup lengkap untuk implementasi aplikasi social media ringan.
- Struktur response konsisten dengan format `success/message/data`.
- Beberapa endpoint bersifat protected dan wajib menggunakan token.
- Untuk endpoint follow, cek ulang route yang digunakan di backend karena dokumentasi tampak sedikit inconsistent.
