// CozyStreak frontend feature extensions. Data stays local and can be moved behind services later.
(() => {
  const originalNavMarkup = navMarkup;
  const originalRenderPage = renderPage;
  const originalHomePage = homePage;
  const rarity = { capybara: "Common", cat: "Common", dog: "Common", bunny: "Rare", bear: "Rare", hamster: "Common", panda: "Epic", fox: "Rare", penguin: "Rare", duck: "Common", frog: "Common", axolotl: "Epic" };
  const rewardGoals = [
    { id: "first-care", title: "A gentle beginning", detail: "Care for your pet once", goal: 1, reward: "Bunny", rarity: "Rare", test: a => a.pets.some(p => p.visits > 0) },
    { id: "streak-seven", title: "A week of cozy days", detail: "Reach a 7-day daily streak", goal: 7, reward: "Panda", rarity: "Epic", test: a => a.streak >= 7 },
    { id: "activity-ten", title: "Little moments add up", detail: "Complete 10 missions", goal: 10, reward: "Fox", rarity: "Rare", test: a => a.missions.filter(m => m.claimed).length >= 10 }
  ];
  const ensureData = () => {
    if (!account) return;
    account.favoritePets ||= [];
    account.room ||= { wallpaper: "garden", floor: "wood", decor: "plant" };
    account.dashboard ||= { hidden: [], order: ["care", "activity", "social"], size: "comfortable" };
    account.posts ||= [];
    account.achievements ||= {};
  };
  const persist = () => { if (account) Store.update(account); };
  const escText = value => esc(value);
  const ownedPet = id => account?.pets.find(p => p.id === id);
  const rarityClass = value => value.toLowerCase();
  const petBadge = pet => `<span class="rarity-badge ${rarityClass(rarity[pet.id] || "Common")}">${rarity[pet.id] || "Common"}</span>`;

  navMarkup = function(mobile = false) {
    if (mobile) {
      const items = [["home","⌂","Home"],["friends","♡","Friends"],["feed","＋","Create"],["chat","☁","Messages"],["profile","☺","Profile"]];
      return items.map(([id, icon, label]) => `<button class="mobile-link ${pageName === id || id === "feed" && pageName === "create" ? "active" : ""}" data-nav="${id === "feed" ? "feed" : id}"><span>${icon}</span><small>${label}</small></button>`).join("");
    }
    const extras = [["adoption","✿","Adoption"],["collection","▣","Collection"],["unlocks","✧","Unlocks"],["feed","＋","Community feed"]];
    return originalNavMarkup(false) + extras.map(([id, icon, label]) => `<button class="nav-link ${pageName === id ? "active" : ""}" data-nav="${id}"><span>${icon}</span>${label}</button>`).join("");
  };

  const hiddenWidget = id => account?.dashboard?.hidden?.includes(id);
  homePage = function() {
    const base = originalHomePage();
    const controls = `<div class="home-tools"><div><span class="eyebrow">YOUR LITTLE WORLD</span><h2>Make it feel like yours</h2><p class="muted small">Arrange your dashboard, visit the adoption garden, or share a cozy moment.</p></div><div class="home-tool-actions"><button class="button soft small-button" data-feature="dashboard">⚙ Customize home</button><button class="button soft small-button" data-nav="adoption">🐾 Adoption garden</button><button class="button soft small-button" data-nav="feed">＋ Community</button></div></div>`;
    const activity = `<section class="card feature-quick-links ${hiddenWidget("activity") ? "feature-hidden" : ""}" data-widget="activity"><div class="section-row"><h2 class="section-title">A few cozy paths</h2><button class="link-button" data-feature="dashboard">Arrange widgets</button></div><div class="quick-link-grid"><button data-nav="collection"><span>🐾</span><b>Pet collection</b><small>${account.pets.length} little friends</small></button><button data-nav="unlocks"><span>🏅</span><b>Unlock center</b><small>See your next milestone</small></button><button data-nav="feed"><span>🌷</span><b>Community feed</b><small>Share a moment</small></button><button data-nav="room"><span>🏡</span><b>Pet room</b><small>Make a cozy space</small></button></div></section>`;
    return controls + base + activity;
  };

  renderPage = function(page) {
    const extra = { adoption: adoptionPage, collection: collectionPage, unlocks: unlocksPage, feed: feedPage, room: roomPage, "pet-detail": petDetailPage };
    return extra[page] ? extra[page]() : originalRenderPage(page);
  };

  function adoptionPage() {
    return `${heading("Adoption garden 🌱", "Meet a new companion when you’re ready. Adoption is a cozy demo feature; no pet is ever lost for missing a streak.", "A NEW LITTLE FRIEND")}<div class="feature-banner adoption-banner"><span>🌼</span><div><b>Every pet deserves gentle care.</b><small>Choose a companion, give them a name, and they’ll join your collection for good.</small></div></div><div class="adoption-grid">${ANIMALS.map((a, index) => {
      const pet = ownedPet(a.id), level = rarity[a.id] || "Common", cost = level === "Common" ? 0 : level === "Rare" ? 12 : 22;
      return `<article class="card adopt-card"><div class="adopt-art">${pet ? svgPet(pet, "idle") : svgPet({ id: a.id, color: "#c58b61", background: "garden", accessory: "" }, "happy")}</div><div class="adopt-card-title"><div><h2>${a.name}</h2><small>${pet ? `Your pal · ${escText(pet.name)}` : `${cost ? `A little treat · ${cost} coins` : "Ready to meet you"}`}</small></div>${petBadge({ id: a.id })}</div><p class="muted small">${["Curious and calm","A gentle little friend","Full of warm energy"][index % 3]} · cosmetic rarity only</p>${pet ? `<button class="button soft full" data-select-pet="${a.id}">Visit ${escText(pet.name)}</button>` : `<button class="button primary full" data-adopt="${a.id}" ${account.coins < cost ? "disabled" : ""}>${cost ? `Adopt · 🪙 ${cost}` : "Adopt for free"}</button>`}</article>`;
    }).join("")}</div>`;
  }

  let collectionQuery = "", collectionFilter = "All", collectionSort = "Newest", collectionLimit = 12;
  function collectionPage() {
    const filters = ["All", "Owned", "Locked", "Common", "Rare", "Epic", "Legendary"];
    let list = ANIMALS.map((a, index) => ({ ...a, pet: ownedPet(a.id), rank: ["Common","Rare","Epic","Legendary"].indexOf(rarity[a.id] || "Common"), index }));
    list = list.filter(p => p.name.toLowerCase().includes(collectionQuery.toLowerCase()));
    if (collectionFilter === "Owned") list = list.filter(p => p.pet);
    else if (collectionFilter === "Locked") list = list.filter(p => !p.pet);
    else if (collectionFilter !== "All") list = list.filter(p => (rarity[p.id] || "Common") === collectionFilter);
    if (collectionSort === "Alphabetical") list.sort((a,b) => a.name.localeCompare(b.name));
    if (collectionSort === "Rarity") list.sort((a,b) => b.rank - a.rank || a.name.localeCompare(b.name));
    if (collectionSort === "Newest") list.reverse();
    return `${heading("Your pet collection 🐾", "Every companion has their own little story. Rarity is just for collecting, never a measure of worth.")}<div class="collection-tools"><input id="collectionSearch" class="search" placeholder="Search pets…" value="${escText(collectionQuery)}" aria-label="Search pet collection"><select id="collectionSort" aria-label="Sort pets">${["Newest","Alphabetical","Rarity"].map(x => `<option ${collectionSort===x?"selected":""}>${x}</option>`).join("")}</select><button class="button soft small-button" data-nav="adoption">＋ Find a pet</button></div><div class="filter-row">${filters.map(f => `<button class="filter-chip ${collectionFilter===f?"selected":""}" data-collection-filter="${f}">${f}</button>`).join("")}</div><div class="pet-collection feature-collection">${list.slice(0,collectionLimit).map(p => `<button class="animal-card ${p.pet?.id===account.petId?"chosen":""}" data-pet-card="${p.id}"><span class="animal-preview">${p.pet?svgPet(p.pet,"idle"):svgPet({id:p.id,color:"#c58b61",background:"garden",accessory:""},"idle")}</span><b>${p.pet?escText(p.pet.name):p.name}</b><small>${p.name}${p.pet?" · yours":" · meet in adoption"}</small>${petBadge(p)}<i>${p.pet?.id===account.petId?"Active companion":p.pet?"View details":"Not adopted yet"}</i></button>`).join("") || `<div class="card empty-note">No pets match those filters.</div>`}</div>${list.length>collectionLimit?`<button class="button soft full load-more" data-feature="load-more">Show more companions</button>`:""}`;
  }

  function petDetailPage() {
    const pet = ownedPet(window.cozySelectedPet) || activePet();
    if (!pet) return `<section class="card empty-note">Choose a companion from your collection.</section>`;
    const active = pet.id === account.petId;
    return `${heading(`${escText(pet.name)} ${petInfo(pet.id).icon}`, "A little detail page for your companion.")}<section class="card pet-detail-layout"><div class="pet-detail-art">${petStage(pet, petMood)}</div><div class="pet-detail-copy">${petBadge(pet)}<h2>${escText(pet.name)}</h2><p class="muted">${petInfo(pet.id).name} · ${active?"Active companion":"In your collection"}</p><p class="muted small">Personality: ${petInfo(pet.id)==="Capybara"?"soft-hearted and easygoing":"curious, kind, and full of little surprises"}</p><div class="detail-meter"><span>💖 Happiness</span><div class="progress"><i style="width:${pet.happiness}%"></i></div><b>${pet.happiness}%</b></div><div class="detail-meter"><span>⚡ Energy</span><div class="progress"><i style="width:${pet.energy}%"></i></div><b>${pet.energy}%</b></div><div class="detail-actions"><button class="button primary" data-select-pet="${pet.id}" ${active?"disabled":""}>${active?"✓ Active pal":"Set as active"}</button><button class="button soft" data-feature="rename-pet" data-pet-id="${pet.id}">Rename</button><button class="button soft" data-nav="studio">Customize</button><button class="button soft" data-nav="room">Visit pet room</button></div></div></section>`;
  }

  function unlocksPage() {
    return `${heading("Unlock center 🏅", "Little milestones bring lasting keepsakes. Missed days never take away a reward you’ve earned.")}<div class="unlock-note">✨ Pets earned here stay in your collection forever. Streak goals are gentle milestones, not pressure.</div><div class="unlock-grid">${rewardGoals.map(goal => {
      const done = !!account.achievements[goal.id] || goal.test(account), progress = goal.id === "first-care" ? Math.min(1, account.pets.reduce((n,p)=>n+p.visits,0)) : goal.id === "streak-seven" ? Math.min(7,account.streak) : Math.min(10,account.missions.filter(m=>m.claimed).length);
      const petId = ANIMALS.find(a=>a.name===goal.reward)?.id || "bunny", claimed = !!account.achievements[`${goal.id}-claimed`] || !!ownedPet(petId);
      return `<article class="card unlock-card ${done?"complete":""}"><div class="unlock-pet">${svgPet({id:petId,color:"#c58b61",background:"garden",accessory:""},done?"happy":"idle")}</div><span class="rarity-badge ${rarityClass(goal.rarity)}">${goal.rarity}</span><h2>${goal.title}</h2><p class="muted small">${goal.detail}</p><div class="progress"><i style="width:${done?100:progress/goal.goal*100}%"></i></div><small>${done?"Milestone complete! ✨":`${progress} / ${goal.goal}`}</small><button class="button ${claimed?"soft":"primary"} full" data-claim-reward="${goal.id}" ${!done||claimed?"disabled":""}>${claimed?"✓ Reward in collection":done?`Claim ${goal.reward}`:"Keep going gently"}</button></article>`;
    }).join("")}</div>`;
  }

  function feedPage() {
    const posts = [...account.posts].sort((a,b)=>b.time-a.time);
    return `${heading("Cozy community 🌷", "Share little wins and kind moments. Posts are saved locally in this frontend.")}<section class="card post-composer"><div class="avatar">${escText(account.avatar)}</div><textarea id="postText" maxlength="280" placeholder="What’s your pet up to today?" aria-label="Write a community post"></textarea><div class="composer-footer"><small class="muted">Demo feed · visible only in this browser</small><button class="button primary" data-feature="create-post">Share a moment ✨</button></div></section><div class="feed-list">${posts.map(p=>`<article class="card feed-post"><div class="post-author"><span class="avatar">${escText(p.avatar)}</span><span><b>${escText(p.author)}</b><small>${new Date(p.time).toLocaleString([], {dateStyle:"medium",timeStyle:"short"})} · demo post</small></span><button class="link-button" data-feature="post-menu" data-post="${p.id}" aria-label="Post options">•••</button></div><p>${escText(p.text)}</p><div class="post-pet-strip"><span>${escText(p.pet || "🐾")}</span><small>A cozy companion says hello</small></div><div class="post-actions"><button class="link-button ${p.liked?"liked":""}" data-like-post="${p.id}">♡ ${p.liked?"Liked":"Like"} · ${p.likes}</button><button class="link-button" data-feature="comment-post" data-post="${p.id}">☁ Comment</button><button class="link-button" data-feature="share-post" data-post="${p.id}">↗ Share</button></div></article>`).join("") || `<section class="card empty-note">No moments yet. Share the first cozy hello!</section>`}</div>`;
  }

  function roomPage() {
    const r = account.room;
    return `${heading(`${escText(activePet().name)}’s cozy room 🏡`, "Pick a room theme and a little decoration. Your changes are saved on this device.")}<section class="card room-preview room-${r.wallpaper}"><div class="room-window">☁️　🌷　☁️</div><div class="room-scene"><span class="room-decor">${r.decor==="plant"?"🪴":r.decor==="lamp"?"🏮":"🧸"}</span>${petStage(activePet(),petMood,"room-pet")}</div><div class="room-floor room-floor-${r.floor}"></div><div class="room-caption"><b>${escText(activePet().name)}’s little hideaway</b><small>Cozy spaces grow one choice at a time.</small></div></section><div class="room-customize-grid"><section class="card"><h2 class="section-title">Wallpaper</h2><div class="room-options">${[["garden","🌷","Flower garden"],["lavender","☁️","Lavender sky"],["peach","🌅","Peach sunset"]].map(([id,icon,label])=>`<button class="background-choice ${r.wallpaper===id?"selected":""}" data-room="wallpaper:${id}"><span>${icon}</span>${label}</button>`).join("")}</div></section><section class="card"><h2 class="section-title">Floor & decorations</h2><div class="room-options">${[["floor:wood","🪵","Warm wood"],["floor:cloud","☁️","Soft cloud"],["decor:plant","🪴","Little plant"],["decor:lamp","🏮","Cozy lamp"],["decor:toy","🧸","Favorite toy"]].map(([id,icon,label])=>`<button class="background-choice ${(id.startsWith("floor:")?r.floor===id.split(":")[1]:r.decor===id.split(":")[1])?"selected":""}" data-room="${id}"><span>${icon}</span>${label}</button>`).join("")}</div></section></div>`;
  }

  function openDashboardEditor() {
    const widgets = [["care","Pet care"],["activity","Quick paths"],["social","Friends & activity"]];
    showModal(`<button class="modal-close" data-action="close-modal">×</button><h2>Make home yours ✨</h2><p class="muted small">Choose which optional home widgets to show. Your main pet and streak stay visible.</p>${widgets.map(([id,label])=>`<label class="dashboard-toggle"><input type="checkbox" data-widget-toggle="${id}" ${hiddenWidget(id)?"":"checked"}><span>${label}</span></label>`).join("")}<label class="dashboard-size-label">Widget size<select id="dashboardSize"><option value="comfortable" ${account.dashboard.size==="comfortable"?"selected":""}>Cozy</option><option value="compact" ${account.dashboard.size==="compact"?"selected":""}>Compact</option></select></label><div class="modal-actions"><button class="button soft" data-feature="dashboard-reset">Restore defaults</button><button class="button primary" data-feature="dashboard-save">Save dashboard</button></div>`);
  }
  function createPost() {
    const text = $("#postText")?.value.trim();
    if (!text) return toast("Write a little hello first 🌼");
    account.posts.push({ id: `post-${Date.now()}`, author: account.username, avatar: account.avatar, text, pet: petInfo().icon, time: Date.now(), likes: 0, liked: false });
    persist(); setPage("feed"); toast("Your cozy moment was shared 🌷");
  }
  function adoptPet(id) {
    const pet = ownedPet(id), info = petInfo(id);
    if (pet) return toast(`${pet.name} is already in your collection 💛`);
    const price = (rarity[id] || "Common") === "Common" ? 0 : (rarity[id] || "Common") === "Rare" ? 12 : 22;
    if (account.coins < price) return toast("A few more cozy coins are needed.");
    account.coins -= price;
    const added = { id, name: info.name, color: "#c58b61", eyes: "happy", accessory: "", background: "garden", happiness: 78, hunger: 28, energy: 82, visits: 0, adoptedAt: new Date().toISOString(), favorite: false };
    account.pets.push(added); account.petId = id; persist(); setPage("pet-detail"); window.cozySelectedPet=id; toast(`Welcome home, ${info.name}! 🎉`);
  }
  function handleFeatureClick(event) {
    const button = event.target.closest("[data-feature], [data-adopt], [data-claim-reward], [data-pet-card], [data-like-post], [data-room]");
    if (!button || !account) return;
    if (button.dataset.feature === "dashboard") return openDashboardEditor();
    if (button.dataset.feature === "load-more") { collectionLimit += 12; return setPage("collection"); }
    if (button.dataset.feature === "create-post") return createPost();
    if (button.dataset.feature === "dashboard-save" || button.dataset.feature === "dashboard-reset") {
      const reset = button.dataset.feature === "dashboard-reset";
      account.dashboard.hidden = reset ? [] : [...document.querySelectorAll("[data-widget-toggle]")].filter(x=>!x.checked).map(x=>x.dataset.widgetToggle);
      account.dashboard.size = reset ? "comfortable" : $("#dashboardSize").value;
      persist(); $("#modalRoot").innerHTML=""; setPage("home"); toast(reset?"Home layout restored 🌷":"Dashboard saved ✨"); return;
    }
    if (button.dataset.feature === "rename-pet") { const pet=ownedPet(button.dataset.petId); const name=prompt("Choose a name for your pet:",pet.name); if(name?.trim()){pet.name=name.trim().slice(0,16);persist();setPage("pet-detail");} return; }
    if (button.dataset.feature === "comment-post") { const text=prompt("Leave a kind comment:"); if(text?.trim()) toast("Your comment was added in this demo 💌"); return; }
    if (button.dataset.feature === "share-post") { toast("This demo post is ready to share with a friend 🌼"); return; }
    if (button.dataset.feature === "post-menu") { const post=account.posts.find(p=>p.id===button.dataset.post); if(post?.author===account.username&&confirm("Delete your post?")){account.posts=account.posts.filter(p=>p.id!==post.id);persist();setPage("feed");}else if(post?.author!==account.username)toast("Thanks for keeping the community kind 💛"); return; }
    if (button.dataset.adopt) return adoptPet(button.dataset.adopt);
    if (button.dataset.petCard) { window.cozySelectedPet=button.dataset.petCard; return ownedPet(button.dataset.petCard)?setPage("pet-detail"):setPage("adoption"); }
    if (button.dataset.claimReward) {
      const goal=rewardGoals.find(x=>x.id===button.dataset.claimReward); if(!goal||!goal.test(account))return;
      account.achievements[goal.id]=true; const id=ANIMALS.find(a=>a.name===goal.reward)?.id;
      if(id&&!ownedPet(id)){const info=petInfo(id);account.pets.push({id,name:info.name,color:"#c58b61",eyes:"happy",accessory:"",background:"garden",happiness:80,hunger:20,energy:90,visits:0,adoptedAt:new Date().toISOString()});}
      account.achievements[`${goal.id}-claimed`]=true;persist();setPage("unlocks");toast(`${goal.reward} joined your collection! 🎉`);return;
    }
    if (button.dataset.likePost) { const post=account.posts.find(p=>p.id===button.dataset.likePost); if(post){post.liked=!post.liked;post.likes=Math.max(0,post.likes+(post.liked?1:-1));persist();setPage("feed");}return; }
    if (button.dataset.room) { const [key,value]=button.dataset.room.split(":"); if(key==="wallpaper")account.room.wallpaper=value;else if(key==="floor")account.room.floor=value;else account.room.decor=value;persist();setPage("room");return; }
  }
  document.addEventListener("click", handleFeatureClick);
  document.addEventListener("input", event => {
    if (event.target.id === "collectionSearch") { collectionQuery=event.target.value; const start=event.target.selectionStart; setPage("collection"); const input=$("#collectionSearch");input.focus();input.setSelectionRange(start,start); }
    if (event.target.matches("[data-widget-toggle]")) { /* saved with the dashboard form */ }
  });
  document.addEventListener("change", event => {
    if(event.target.id==="collectionSort"){collectionSort=event.target.value;setPage("collection");}
    if(event.target.matches("[data-collection-filter]")){collectionFilter=event.target.dataset.collectionFilter;setPage("collection");}
  });
  document.addEventListener("click", event => {
    const filter=event.target.closest("[data-collection-filter]");
    if(filter){collectionFilter=filter.dataset.collectionFilter;setPage("collection");}
  });
  const originalSetPage = setPage;
  setPage = function(page) { ensureData(); if(page==="create")page="feed"; if(page==="messages")page="chat"; originalSetPage(page); };
  if (account) { ensureData(); persist(); setPage(pageName || "home"); }
})();
