LoadData();

let postsCache = [];
let commentsCache = [];

async function LoadData() {
    await Promise.all([loadPosts(), loadComments()]);
}

async function loadPosts() {
    try {
        const res = await fetch('http://localhost:3000/posts');
        if (!res.ok) {
            throw new Error('Không thể tải danh sách posts');
        }
        postsCache = await res.json();
        renderPosts();
    } catch (error) {
        notifyError('Không thể tải danh sách posts', error);
    }
}

async function loadComments() {
    try {
        const res = await fetch('http://localhost:3000/comments');
        if (!res.ok) {
            throw new Error('Không thể tải danh sách comments');
        }
        commentsCache = await res.json();
        renderComments();
    } catch (error) {
        notifyError('Không thể tải danh sách comments', error);
    }
}

function renderPosts() {
    const body = document.getElementById('post-body');
    if (!body) {
        return;
    }
    body.innerHTML = postsCache.map(convertPostToHTML).join('');
}

function convertPostToHTML(post) {
    const rowClass = post.isDeleted ? ' class="is-deleted"' : '';
    const deleteDisabled = post.isDeleted ? ' disabled' : '';
    return `<tr${rowClass}>
        <td data-field="id">${post.id ?? ''}</td>
        <td data-field="title">${post.title ?? ''}</td>
        <td data-field="views">${post.views ?? ''}</td>
        <td>
            <button type="button" onclick="Delete('${post.id}')"${deleteDisabled}>Xóa mềm</button>
        </td>
    </tr>`;
}

function renderComments() {
    const body = document.getElementById('comment-body');
    if (!body) {
        return;
    }
    body.innerHTML = commentsCache.map(convertCommentToHTML).join('');
}

function convertCommentToHTML(comment) {
    const rowClass = comment.isDeleted ? ' class="is-deleted"' : '';
    const deleteDisabled = comment.isDeleted ? ' disabled' : '';
    return `<tr${rowClass}>
        <td data-field="id">${comment.id ?? ''}</td>
        <td data-field="postId">${comment.postId ?? ''}</td>
        <td data-field="text">${comment.text ?? ''}</td>
        <td>
            <button type="button" onclick="deleteComment('${comment.id}')"${deleteDisabled}>Xóa mềm</button>
        </td>
    </tr>`;
}

function getNextId(items) {
    const maxId = items.reduce((max, item) => {
        const numericId = Number(item.id);
        return Number.isFinite(numericId) && numericId > max ? numericId : max;
    }, 0);
    return String(maxId + 1);
}

function normalizeNumber(value) {
    const num = Number(value);
    return Number.isFinite(num) ? num : 0;
}

async function saveData() {
    const idField = document.getElementById('id_txt');
    const titleField = document.getElementById('title_txt');
    const viewsField = document.getElementById('views_txt');

    const id = idField.value.trim();
    const title = titleField.value.trim();
    const views = normalizeNumber(viewsField.value.trim());

    if (!id) {
        notifyError('Vui lòng nhập ID của bài viết cần cập nhật.');
        return false;
    }
    if (!title) {
        notifyError('Tiêu đề không được để trống.');
        return false;
    }

    try {
        const existing = postsCache.find((post) => post.id === id);
        if (!existing) {
            notifyError('Không tìm thấy bài viết cần cập nhật.');
            return false;
        }
        const payload = {
            ...existing,
            title,
            views
        };
        const resPUT = await fetch('http://localhost:3000/posts/' + id, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        await ensureSuccess(resPUT, 'Cập nhật bài viết thất bại');
        await loadPosts();
        resetPostForm();
    } catch (error) {
        notifyError('Không thể lưu bài viết', error);
    }

    return false;
}

async function createPost() {
    const idField = document.getElementById('id_txt');
    const titleField = document.getElementById('title_txt');
    const viewsField = document.getElementById('views_txt');

    const title = titleField.value.trim();
    const views = normalizeNumber(viewsField.value.trim());

    if (!title) {
        notifyError('Tiêu đề không được để trống.');
        return;
    }

    try {
        const newId = getNextId(postsCache);
        const payload = {
            id: newId,
            title,
            views,
            isDeleted: false
        };
        const resPOST = await fetch('http://localhost:3000/posts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        await ensureSuccess(resPOST, 'Tạo bài viết thất bại');
        await loadPosts();
        resetPostForm();
        idField.value = '';
    } catch (error) {
        notifyError('Không thể thêm bài viết', error);
    }
}

async function saveComment() {
    const idField = document.getElementById('comment_id_txt');
    const postIdField = document.getElementById('comment_post_id_txt');
    const textField = document.getElementById('comment_text_txt');

    const id = idField.value.trim();
    const postId = postIdField.value.trim();
    const text = textField.value.trim();

    if (!id) {
        notifyError('Vui lòng nhập ID bình luận cần cập nhật.');
        return false;
    }
    if (!postId || !text) {
        notifyError('Post ID và nội dung không được để trống.');
        return false;
    }

    try {
        const existing = commentsCache.find((comment) => comment.id === id);
        if (!existing) {
            notifyError('Không tìm thấy bình luận cần cập nhật.');
            return false;
        }
        const payload = {
            ...existing,
            postId,
            text
        };
        const resPUT = await fetch('http://localhost:3000/comments/' + id, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        await ensureSuccess(resPUT, 'Cập nhật bình luận thất bại');
        await loadComments();
        resetCommentForm();
    } catch (error) {
        notifyError('Không thể lưu bình luận', error);
    }

    return false;
}

async function createComment() {
    const idField = document.getElementById('comment_id_txt');
    const postIdField = document.getElementById('comment_post_id_txt');
    const textField = document.getElementById('comment_text_txt');

    const postId = postIdField.value.trim();
    const text = textField.value.trim();

    if (!postId || !text) {
        notifyError('Post ID và nội dung không được để trống.');
        return;
    }

    try {
        const newId = getNextId(commentsCache);
        const payload = {
            id: newId,
            postId,
            text,
            isDeleted: false
        };
        const resPOST = await fetch('http://localhost:3000/comments', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        await ensureSuccess(resPOST, 'Tạo bình luận thất bại');
        await loadComments();
        resetCommentForm();
        idField.value = '';
    } catch (error) {
        notifyError('Không thể thêm bình luận', error);
    }
}

async function Delete(id) {
    const postId = String(id);
    if (!postId) {
        return;
    }
    try {
        const res = await fetch('http://localhost:3000/posts/' + postId, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ isDeleted: true })
        });
        await ensureSuccess(res, 'Xóa mềm bài viết thất bại');
        await loadPosts();
    } catch (error) {
        notifyError('Không thể xóa mềm bài viết', error);
    }
}

async function deleteComment(id) {
    const commentId = String(id);
    if (!commentId) {
        return;
    }
    try {
        const res = await fetch('http://localhost:3000/comments/' + commentId, {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ isDeleted: true })
        });
        await ensureSuccess(res, 'Xóa mềm bình luận thất bại');
        await loadComments();
    } catch (error) {
        notifyError('Không thể xóa mềm bình luận', error);
    }
}

function resetPostForm() {
    const form = document.getElementById('post-form');
    form?.reset();
}

function resetCommentForm() {
    const form = document.getElementById('comment-form');
    form?.reset();
}

async function ensureSuccess(response, message) {
    if (response.ok) {
        return;
    }
    let details = '';
    try {
        details = await response.text();
    } catch {
        details = '[no response body]';
    }
    throw new Error(`${message}: ${response.status} ${response.statusText} - ${details}`);
}

function notifyError(message, error) {
    const reason = error?.message ?? '';
    console.error(message, reason);
    alert(`${message}${reason ? `\nChi tiết: ${reason}` : ''}`);
}