const addButton = document.getElementById("addBtn");
const notesList = document.getElementById("notes-added");
const completedList = document.getElementById("notes-completed"); // Ensure this is defined globally

// --- Initial Setup ---
// Add event listener (outside of the function)
addButton.addEventListener("click", addNotes);

// Call this function when the HTML content is fully loaded
document.addEventListener("DOMContentLoaded", fetchAndDisplayNotes);

// --- API FUNCTIONS ---

async function fetchAndDisplayNotes() {
  // Clear the current lists to avoid duplicate entries on refresh/load
  notesList.innerHTML = "";
  completedList.innerHTML = "";

  try {
    // GET request to fetch ALL notes
    const response = await axios.get(
      "https://crudcrud.com/api/76fca0bbfce24ded81f19402d814d966/notes"
    );

    // Iterate through all notes returned by the server
    response.data.forEach((note) => {
      // Use the existing display function to render each note
      display(note); // The display function handles the sorting based on note.done
    });
  } catch (err) {
    console.error("Error fetching notes:", err);
    alert("Failed to load notes from the server.");
  }
}

async function addNotes(event) {
  event.preventDefault();

  const noteTitle = document.getElementById("noteTitle").value;
  const noteContent = document.getElementById("noteContent").value;
  const noteDate = document.getElementById("noteDate").value;

  if (noteTitle.trim() === "") {
    alert("Please enter a title for the note.");
    return;
  }

  const data = {
    noteTitle,
    noteContent,
    noteDate,
    done: false, // Initial state must be false
  };

  try {
    const response = await axios.post(
      "https://crudcrud.com/api/76fca0bbfce24ded81f19402d814d966/notes",
      data
    );

    const serverNote = response.data;
    display(serverNote); // Display the note after successful save
  } catch (err) {
    console.error("Error saving note:", err);
    alert("Error saving note. Check console for details.");
    return;
  }

  // Clear the form inputs
  document.getElementById("noteTitle").value = "";
  document.getElementById("noteContent").value = "";
  document.getElementById("noteDate").value = "";
}

async function deleteNote(id) {
  const liToDelete = document.querySelector(`[data-id="${id}"]`);

  try {
    await axios.delete(
      `https://crudcrud.com/api/76fca0bbfce24ded81f19402d814d966/notes/${id}`
    );

    // If the API call succeeds, remove the item from the UI
    if (liToDelete) {
      liToDelete.remove();
      console.log(`Note with ID ${id} deleted successfully.`);
    }
  } catch (err) {
    console.error("Error deleting note:", err);
    alert("Failed to delete note from server. Check console for details.");
  }
}

async function addToCompleted(note) {
  const updatedNote = {
    ...note,
    done: true,
  };

  delete updatedNote._id;

  const liToMove = document.querySelector(`[data-id="${note._id}"]`);

  try {
    await axios.put(
      `https://crudcrud.com/api/76fca0bbfce24ded81f19402d814d966/notes/${note._id}`,
      updatedNote
    );

    // --- UI UPDATE (Runs ONLY if the PUT request was successful) ---

    if (liToMove) {
      // 1. Remove the Done/Remove buttons wrapper
      const buttonWrapper = liToMove.querySelector(".d-flex.flex-shrink-0");
      if (buttonWrapper) {
        buttonWrapper.remove();
      }

      // 2. Create and append the "Completed" badge
      const completionText = document.createElement("span");
      completionText.className = "badge bg-success ms-3";
      completionText.textContent = "Completed";

      // Re-create the new button wrapper with only the badge inside
      const newButtonWrapper = document.createElement("div");
      newButtonWrapper.className = "d-flex flex-shrink-0";
      newButtonWrapper.appendChild(completionText);
      liToMove.appendChild(newButtonWrapper);

      // 3. Move the entire list item to the 'Completed Notes' list
      completedList.appendChild(liToMove);

      console.log(`Note ${note._id} marked as complete and moved.`);
    }
  } catch (err) {
    console.error(
      "Error marking note as complete:",
      err.response ? err.response.data : err
    );
    alert("Failed to update note status on the server.");
  }
}

// --- DISPLAY FUNCTION (MODIFIED FOR SORTING) ---

function display(data) {
  // 3. Create the Parent List Item
  const li = document.createElement("li");
  li.setAttribute("data-id", data._id);
  li.className = "d-flex align-items-center py-2 border-bottom";

  // 4. Create the main Content container
  const contentDiv = document.createElement("div");
  contentDiv.className =
    "d-flex align-items-center flex-grow-1 me-2 overflow-hidden";

  const titleElement = document.createElement("strong");
  titleElement.textContent = data.noteTitle;
  titleElement.className = "text-truncate me-2";

  const dateElement = document.createElement("small");
  dateElement.textContent = `[${data.noteDate || "No Date"}]`;
  dateElement.className = "text-muted me-3 flex-shrink-0";

  const contentText = document.createElement("span");
  contentText.style.whiteSpace = "nowrap";
  contentText.style.overflow = "hidden";
  contentText.style.textOverflow = "ellipsis";
  contentText.textContent = data.noteContent || "No details entered.";
  contentText.className = "d-inline-block flex-grow-1";

  const buttonWrapper = document.createElement("div");
  buttonWrapper.className = "d-flex flex-shrink-0";

  // --- Buttons Setup & Logic ---

  if (!data.done) {
    // Note is NOT done: show Done/Remove buttons and attach listeners
    const doneBtn = document.createElement("button");
    doneBtn.textContent = "Done";
    doneBtn.className = "btn btn-success btn-sm done-btn";
    doneBtn.type = "button";

    const removeBtn = document.createElement("button");
    removeBtn.textContent = "Remove";
    removeBtn.className = "btn btn-danger btn-sm ms-1 remove-btn";
    removeBtn.type = "button";

    removeBtn.addEventListener("click", () => {
      deleteNote(data._id);
    });

    doneBtn.addEventListener("click", () => {
      addToCompleted(data);
    });

    buttonWrapper.appendChild(doneBtn);
    buttonWrapper.appendChild(removeBtn);
  } else {
    // Note IS done: show the "Completed" badge
    const completionText = document.createElement("span");
    completionText.className = "badge bg-success ms-3";
    completionText.textContent = "Completed";
    buttonWrapper.appendChild(completionText);
  }

  // --- Assembly ---
  contentDiv.appendChild(titleElement);
  contentDiv.appendChild(dateElement);
  contentDiv.appendChild(contentText);

  li.appendChild(contentDiv);
  li.appendChild(buttonWrapper);

  // 9. APPEND TO CORRECT LIST based on the 'done' status
  if (data.done) {
    completedList.appendChild(li); // Send to completed list
  } else {
    notesList.appendChild(li); // Send to active list
  }
}
