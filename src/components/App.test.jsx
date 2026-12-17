import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../App.jsx";
import { createDemoBackend } from "../services/demoRepository.js";
import { createAppServices } from "../services/backendFactory.js";

function renderApp() {
  const backend = createDemoBackend({ persist: false });
  const services = createAppServices(backend);
  const user = userEvent.setup();
  render(<App services={services} />);
  return { user, services };
}

async function signInAs(user, email, password) {
  const emailInput = screen.getByLabelText(/email/i);
  const passwordInput = screen.getByLabelText(/password/i);
  await user.clear(emailInput);
  await user.type(emailInput, email);
  await user.clear(passwordInput);
  await user.type(passwordInput, password);
  await user.click(screen.getByRole("button", { name: /^sign in$/i }));
}

describe("TaskFlow RBAC React UI (TDD)", () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
  });

  it("renders email/password login and shows an inline error for invalid credentials", async () => {
    const { user } = renderApp();

    await signInAs(user, "manager@taskflow.dev", "wrongpassword");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /invalid email or password/i
    );
  });

  it("allows registering a new account with role selection", async () => {
    const { user } = renderApp();

    await user.click(screen.getByRole("button", { name: /create account/i }));
    await user.type(screen.getByLabelText(/full name/i), "Kiran Patel");
    await user.type(screen.getByLabelText(/email/i), "kiran@taskflow.dev");
    await user.type(screen.getByLabelText(/password/i), "secret123");
    await user.selectOptions(screen.getByLabelText(/role/i), "employee");
    await user.click(screen.getByRole("button", { name: /register/i }));

    expect(
      await screen.findByRole("heading", { name: /employee task portal/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/kiran patel/i)).toBeInTheDocument();
  });

  it("shows only Manager controls for Manager role and hides Employee/PM-only forms", async () => {
    const { user } = renderApp();

    await signInAs(user, "manager@taskflow.dev", "manager123");

    expect(
      await screen.findByRole("heading", { name: /manager dashboard/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /assign to product manager/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /product manager workspace/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /employee task portal/i })
    ).not.toBeInTheDocument();
  });

  it("validates Manager task creation error flow when title is empty", async () => {
    const { user } = renderApp();

    await signInAs(user, "manager@taskflow.dev", "manager123");
    await screen.findByRole("heading", { name: /manager dashboard/i });

    await user.click(
      screen.getByRole("button", { name: /assign to product manager/i })
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /task title is required/i
    );
  });

  it("shows Product Manager workspace, hides Manager form, and lets PM assign work to an Employee", async () => {
    const { user } = renderApp();

    await signInAs(user, "pm@taskflow.dev", "product123");

    expect(
      await screen.findByRole("heading", { name: /product manager workspace/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /assign to product manager/i })
    ).not.toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/work item title/i),
      "Write Auth Unit Tests"
    );
    await user.selectOptions(screen.getByLabelText(/priority/i), "high");
    await user.clear(screen.getByLabelText(/due date/i));
    await user.type(screen.getByLabelText(/due date/i), "2026-12-23");
    await user.click(screen.getByRole("button", { name: /assign to employee/i }));

    expect(await screen.findByText("Write Auth Unit Tests")).toBeInTheDocument();
  });

  it("shows validation error when Product Manager submits a work item without a title", async () => {
    const { user } = renderApp();

    await signInAs(user, "pm@taskflow.dev", "product123");
    await screen.findByRole("heading", { name: /product manager workspace/i });

    await user.click(screen.getByRole("button", { name: /assign to employee/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /work item title is required/i
    );
  });

  it("renders Employee portal with upcoming tasks and supports status progression", async () => {
    const { user } = renderApp();

    await signInAs(user, "employee@taskflow.dev", "employee123");

    expect(
      await screen.findByRole("heading", { name: /employee task portal/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /assign to product manager/i })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /assign to employee/i })
    ).not.toBeInTheDocument();

    const firstCard = (
      await screen.findByText("Build Employee Upcoming Tasks View")
    ).closest("article");
    expect(firstCard).toBeTruthy();

    await user.click(within(firstCard).getByRole("button", { name: /start task/i }));
    expect(
      await within(firstCard).findByRole("button", { name: /mark done/i })
    ).toBeInTheDocument();

    await user.click(within(firstCard).getByRole("button", { name: /mark done/i }));
    expect(await within(firstCard).findByText(/^done$/i)).toBeInTheDocument();
  });

  it("supports the full end-to-end Manager -> Product Manager -> Employee task handoff", async () => {
    const { user } = renderApp();

    // 1. Manager assigns strategic task to Product Manager
    await signInAs(user, "manager@taskflow.dev", "manager123");
    await screen.findByRole("heading", { name: /manager dashboard/i });
    await user.type(
      screen.getByLabelText(/task title/i),
      "Ship Billing Analytics"
    );
    await user.type(
      screen.getByLabelText(/description/i),
      "Deliver monthly billing dashboard for enterprise users."
    );
    await user.clear(screen.getByLabelText(/due date/i));
    await user.type(screen.getByLabelText(/due date/i), "2026-12-29");
    await user.click(
      screen.getByRole("button", { name: /assign to product manager/i })
    );
    expect(await screen.findByText("Ship Billing Analytics")).toBeInTheDocument();

    // 2. Sign out and sign in as Product Manager
    await user.click(screen.getByRole("button", { name: /sign out/i }));
    await signInAs(user, "pm@taskflow.dev", "product123");
    await screen.findByRole("heading", { name: /product manager workspace/i });
    expect(await screen.findByText("Ship Billing Analytics")).toBeInTheDocument();

    const parentSelect = screen.getByLabelText(/manager task/i);
    const matchingOption = within(parentSelect)
      .getAllByRole("option")
      .find((opt) => opt.textContent.includes("Ship Billing Analytics"));
    await user.selectOptions(parentSelect, matchingOption.value);

    await user.type(
      screen.getByLabelText(/work item title/i),
      "Create CSV Export Endpoint"
    );
    await user.clear(screen.getByLabelText(/due date/i));
    await user.type(screen.getByLabelText(/due date/i), "2026-12-20");
    await user.click(screen.getByRole("button", { name: /assign to employee/i }));
    expect(
      await screen.findByText("Create CSV Export Endpoint")
    ).toBeInTheDocument();

    // 3. Sign out and sign in as Employee to see the new upcoming task
    await user.click(screen.getByRole("button", { name: /sign out/i }));
    await signInAs(user, "employee@taskflow.dev", "employee123");
    await screen.findByRole("heading", { name: /employee task portal/i });

    expect(
      await screen.findByText("Create CSV Export Endpoint")
    ).toBeInTheDocument();
  }, 15000);

  it("defaults to crisp green-white light theme, renders MetroPolis IT Task Management branding, and toggles theme", async () => {
    const { user } = renderApp();
    const rootShell = document.querySelector("[data-theme]");
    expect(rootShell).toHaveAttribute("data-theme", "light");
    expect(
      screen.getAllByText(/MetroPolis IT Task Management/i).length
    ).toBeGreaterThan(0);

    await user.click(
      screen.getByRole("button", { name: /switch to dark mode/i })
    );
    expect(rootShell).toHaveAttribute("data-theme", "dark");

    await user.click(
      screen.getByRole("button", { name: /switch to light mode/i })
    );
    expect(rootShell).toHaveAttribute("data-theme", "light");
  });

  it("lets a Product Manager split one task across two employees from the workspace UI", async () => {
    const { user } = renderApp();
    await signInAs(user, "pm@taskflow.dev", "product123");
    await screen.findByRole("heading", { name: /product manager workspace/i });

    await user.type(
      screen.getByLabelText(/work item title/i),
      "Joint Security Review"
    );
    const secondEmployeeCheckbox = await screen.findByLabelText(/ananya iyer/i);
    await user.click(secondEmployeeCheckbox);

    await user.click(
      screen.getByRole("button", { name: /split & assign to 2 employees/i })
    );

    const assignedCards = await screen.findAllByText("Joint Security Review");
    expect(assignedCards).toHaveLength(2);
  });

  it("filters employee tasks by search query and opens task detail modal", async () => {
    const { user } = renderApp();
    await signInAs(user, "employee@taskflow.dev", "employee123");
    await screen.findByRole("heading", { name: /employee task portal/i });

    const searchInput = screen.getByPlaceholderText(/search upcoming tasks/i);
    await user.type(searchInput, "Firestore");

    expect(
      screen.getByText("Verify Firestore Security Rules")
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Build Employee Upcoming Tasks View")
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /details/i }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Verify Firestore Security Rules")).toBeInTheDocument();

    await user.click(within(dialog).getByRole("button", { name: /close/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lets a Manager inspect an initiative breakdown modal and open the Team Directory modal", async () => {
    const { user } = renderApp();
    await signInAs(user, "manager@taskflow.dev", "manager123");
    await screen.findByRole("heading", { name: /manager dashboard/i });

    await user.click(await screen.findByRole("button", { name: /view breakdown/i }));
    const breakdownDialog = await screen.findByRole("dialog");
    expect(
      within(breakdownDialog).getByText(/Build Employee Upcoming Tasks View/i)
    ).toBeInTheDocument();
    await user.click(within(breakdownDialog).getByRole("button", { name: /close/i }));

    await user.click(screen.getByRole("button", { name: /team directory/i }));
    const teamDialog = await screen.findByRole("dialog");
    expect(within(teamDialog).getByText(/Priya Nair/i)).toBeInTheDocument();
    expect(within(teamDialog).getByText(/Rohan Sharma/i)).toBeInTheDocument();
  });
});
