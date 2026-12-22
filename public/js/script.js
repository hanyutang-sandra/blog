(function initSidebar(document) {
  var toggle = document.querySelector(".sidebar-toggle");
  var sidebar = document.querySelector("#sidebar");
  var checkbox = document.querySelector("#sidebar-checkbox");

  if (!toggle || !sidebar || !checkbox) return;

  document.addEventListener("click", function closeSidebar(event) {
    var target = event.target;

    if (!checkbox.checked ||
        sidebar.contains(target) ||
        target === checkbox ||
        target === toggle) return;

    checkbox.checked = false;
  }, false);
})(document);

(function initCategoryFilter(document) {
  var categoryFilter = document.querySelector("#category-filter");
  var paginatedPosts = document.querySelector("#paginated-posts");
  var allPosts = document.querySelector("#all-posts");
  var pagination = document.querySelector(".pagination");

  if (!categoryFilter || !paginatedPosts || !allPosts) return;

  categoryFilter.addEventListener("change", function filterPosts() {
    var selectedCategory = categoryFilter.value;
    var showAllCategories = selectedCategory === "all";

    paginatedPosts.hidden = !showAllCategories;
    allPosts.hidden = showAllCategories;
    if (pagination) pagination.hidden = !showAllCategories;

    allPosts.querySelectorAll(".post").forEach(function updatePost(post) {
      post.hidden = !showAllCategories && post.dataset.category !== selectedCategory;
    });
  });
})(document);
