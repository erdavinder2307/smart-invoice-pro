import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import axios from "axios";
import LifecycleArchiveDialog from "../../components/common/LifecycleArchiveDialog";

jest.mock("axios");

const renderBulk = (props) => render(
  <LifecycleArchiveDialog
    open
    mode="bulk-archive"
    entityType="vendor"
    entityIds={["v-1", "v-2"]}
    entityLabel="Vendor"
    onClose={jest.fn()}
    {...props}
  />
);

describe("LifecycleArchiveDialog, bulk archive", () => {
  beforeEach(() => jest.clearAllMocks());

  it("does not promise that unlinked records are deleted", () => {
    renderBulk();
    expect(screen.queryByText(/will be permanently deleted/)).not.toBeInTheDocument();
    expect(screen.getByText(/only if your role may delete them.*All other records are archived/)).toBeInTheDocument();
  });

  it("says how many were archived when some failed", async () => {
    axios.post.mockResolvedValue({ data: { processedCount: 1, archivedCount: 1, deletedCount: 0, failedCount: 1 } });
    renderBulk();
    fireEvent.click(screen.getByRole("button", { name: /Process All/ }));
    expect(await screen.findByText(/0 deleted, 1 archived\. 1 failed\./)).toBeInTheDocument();
  });

  it("shows why the role may not do it", async () => {
    axios.post.mockRejectedValue({ response: { status: 403, data: { error: "Forbidden — vendors.edit permission required" } } });
    const onConfirmed = jest.fn();
    renderBulk({ onConfirmed });
    fireEvent.click(screen.getByRole("button", { name: /Process All/ }));
    expect(await screen.findByText("Forbidden — vendors.edit permission required")).toBeInTheDocument();
    await waitFor(() => expect(onConfirmed).not.toHaveBeenCalled());
  });
});
