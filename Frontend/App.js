import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Image,
} from "react-native";
import {
  fetchTickets,
  getTicketEvidenceUrl,
  updateTicketPayment,
} from "./config/api";

export default function App() {
  const [screen, setScreen] = useState("Camera");
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [evidenceLoadError, setEvidenceLoadError] = useState(false);
  const [filter, setFilter] = useState("All");
  const [isLoadingTickets, setIsLoadingTickets] = useState(true);
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [apiError, setApiError] = useState("");
  const [canRetryTickets, setCanRetryTickets] = useState(false);
  const [reloadTicketsKey, setReloadTicketsKey] = useState(0);

  function countTicketsByStatus(status) {
  return tickets.filter((ticket) => ticket.status === status).length;
}

  useEffect(() => {
    let active = true;
    setIsLoadingTickets(true);
    setApiError("");
    setCanRetryTickets(false);
    fetchTickets()
      .then((loadedTickets) => {
        if (active) setTickets(loadedTickets);
      })
      .catch((error) => {
        if (active) {
          setApiError(error.message);
          setCanRetryTickets(true);
        }
      })
      .finally(() => {
        if (active) setIsLoadingTickets(false);
      });
    return () => {
      active = false;
    };
  }, [reloadTicketsKey]);

  function openTicket(ticket) {
    setSelectedTicket(ticket);
    setEvidenceLoadError(false);
    setScreen("Details");
  }

  async function changePaymentStatus() {
    setIsSavingPayment(true);
    setApiError("");
    try {
      const updatedTicket = await updateTicketPayment(
        selectedTicket.id,
        selectedTicket.status !== "Paid"
      );
      setTickets((currentTickets) =>
        currentTickets.map((ticket) =>
          String(ticket.id) === String(updatedTicket.id) ? updatedTicket : ticket
        )
      );
      setSelectedTicket(updatedTicket);
    } catch (error) {
      setApiError(error.message);
      setCanRetryTickets(false);
    } finally {
      setIsSavingPayment(false);
    }
  }

  function showTickets() {
    setScreen("Tickets");
  }

  function showCamera() {
    setScreen("Camera");
  }

  function showEvidence() {
    setScreen("Evidence");
  }

  const visibleTickets =
    filter === "All"
      ? tickets
      : tickets.filter((ticket) => ticket.status === filter);
  const selectedEvidenceUrl = getTicketEvidenceUrl(selectedTicket);

  function getStatusStyle(status) {
    if (status === "Paid") {
      return styles.paidStatus;
    }

    if (status === "Contested") {
      return styles.contestedStatus;
    }

    return styles.unpaidStatus;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>DASH CAM</Text>
        <Text style={styles.headerSubtitle}>Ticket Management</Text>
      </View>
      {apiError ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{apiError}</Text>
          {canRetryTickets ? (
            <TouchableOpacity onPress={() => setReloadTicketsKey((key) => key + 1)}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {screen === "Camera" && (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.pageTitle}>Camera</Text>
          <Text style={styles.description}>
            Monitor your dash camera and review detected tickets.
          </Text>

          <View style={styles.cameraBox}>
            <Text style={styles.cameraIcon}>📷</Text>
            <Text style={styles.cameraTitle}>Camera Not Connected</Text>
            <Text style={styles.cameraText}>
              Your dash camera connection will be added later.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={showTickets}
          >
            <Text style={styles.primaryButtonText}>View Detected Tickets</Text>
          </TouchableOpacity>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Ticket Summary</Text>
            <Text style={styles.summaryText}>
              Total tickets: {tickets.length}
            </Text>
            <Text style={styles.summaryText}>
              Unpaid tickets: {countTicketsByStatus("Unpaid")}
            </Text>
            <Text style={styles.summaryText}>
              Paid tickets: {countTicketsByStatus("Paid")}
          </Text>
          </View>
        </ScrollView>
      )}

      {screen === "Tickets" && (
        <View style={styles.content}>
          <Text style={styles.pageTitle}>Detected Tickets</Text>
          <Text style={styles.description}>
            Select a ticket to view its information.
          </Text>

          <View style={styles.filterRow}>
            {["All", "Unpaid", "Paid"].map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.filterButton,
                  filter === item && styles.activeFilter,
                ]}
                onPress={() => setFilter(item)}
              >
                <Text
                  style={[
                    styles.filterText,
                    filter === item && styles.activeFilterText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <ScrollView>
            {isLoadingTickets && (
              <Text style={styles.emptyText}>Loading tickets...</Text>
            )}
            {!isLoadingTickets && visibleTickets.length === 0 && (
              <Text style={styles.emptyText}>
                No tickets in this category.
              </Text>
            )}

            {!isLoadingTickets && visibleTickets.map((ticket) => (
              <TouchableOpacity
                key={ticket.id}
                style={styles.ticketCard}
                onPress={() => openTicket(ticket)}
              >
                <View style={styles.ticketInfo}>
                  <Text style={styles.ticketTitle}>{ticket.type}</Text>
                  <Text style={styles.ticketMeta}>
                    {ticket.zone} · ${ticket.price.toFixed(2)}
                  </Text>
                </View>

                <Text style={[styles.status, getStatusStyle(ticket.status)]}>
                  {ticket.status}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {screen === "Details" && selectedTicket && (
        <ScrollView contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={showTickets}>
            <Text style={styles.backButton}>‹ Back to tickets</Text>
          </TouchableOpacity>

          <Text style={styles.pageTitle}>Ticket Details</Text>
          <Text style={styles.ticketTitle}>{selectedTicket.type}</Text>

          <Text style={[styles.status, getStatusStyle(selectedTicket.status)]}>
            {selectedTicket.status}
          </Text>

          <TouchableOpacity
            style={styles.evidenceBox}
            onPress={showEvidence}
          >
            {selectedEvidenceUrl && !evidenceLoadError ? (
              <Image
                source={{ uri: selectedEvidenceUrl }}
                style={styles.evidencePreview}
                resizeMode="cover"
                onError={() => setEvidenceLoadError(true)}
              />
            ) : (
              <Text style={styles.cameraIcon}>🖼️</Text>
            )}
            <Text style={styles.evidenceTitle}>
              {selectedEvidenceUrl && !evidenceLoadError
                ? "View Evidence"
                : "No Evidence Available"}
            </Text>
            <Text style={styles.evidenceText}>
              {evidenceLoadError
                ? "Evidence could not be loaded"
                : selectedEvidenceUrl
                ? "Tap to view ticket evidence"
                : "There is no image attached to this ticket."}
            </Text>
          </TouchableOpacity>

          <View style={styles.summaryCard}>
            <Text style={styles.detailLabel}>Realtime</Text>
            <Text style={styles.detailValue}>{selectedTicket.realtime}</Text>

            <View style={styles.line} />

            <Text style={styles.detailLabel}>Location</Text>
            <Text style={styles.detailValue}>{selectedTicket.zone}</Text>

            <View style={styles.line} />

            <Text style={styles.detailLabel}>Rule</Text>
            <Text style={styles.detailValue}>{selectedTicket.rule}</Text>

            <View style={styles.line} />

            <Text style={styles.detailLabel}>Amount</Text>
            <Text style={styles.detailValue}>${selectedTicket.price.toFixed(2)}</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.paymentButton,
              selectedTicket.status === "Paid" && styles.unpaidButton,
            ]}
            onPress={changePaymentStatus}
            disabled={isSavingPayment || selectedTicket.status === "Contested"}
          >
            <Text style={styles.paymentButtonText}>
              {isSavingPayment
                ? "Saving..."
                : selectedTicket.status === "Paid"
                ? "☐ Mark as Unpaid"
                : "☑ Mark as Paid"}
            </Text>
          </TouchableOpacity>

          {selectedTicket.status === "Contested" && (
            <Text style={styles.description}>
              Contested tickets cannot be marked as paid here.
            </Text>
          )}
        </ScrollView>
      )}

      {screen === "Evidence" && (
        <View style={styles.content}>
          <TouchableOpacity onPress={() => setScreen("Details")}>
            <Text style={styles.backButton}>‹ Back to ticket</Text>
          </TouchableOpacity>

          <Text style={styles.pageTitle}>Ticket Evidence</Text>

          {selectedEvidenceUrl && !evidenceLoadError ? (
            <Image
              source={{ uri: selectedEvidenceUrl }}
              style={styles.fullEvidenceImage}
              resizeMode="contain"
              onError={() => setEvidenceLoadError(true)}
            />
          ) : (
            <View style={styles.cameraBox}>
              <Text style={styles.cameraIcon}>🖼️</Text>
              <Text style={styles.cameraTitle}>
                {evidenceLoadError ? "Evidence Could Not Be Loaded" : "No Evidence Available"}
              </Text>
              <Text style={styles.cameraText}>
                {evidenceLoadError
                  ? "Check that the server is reachable and the evidence file exists."
                  : "This ticket does not have an evidence image attached."}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navButton}
          onPress={showCamera}
        >
          <Text style={styles.navIcon}>⌂</Text>
          <Text
            style={[
              styles.navText,
              screen === "Camera" && styles.activeNavText,
            ]}
          >
            Camera
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navButton}
          onPress={showTickets}
        >
          <Text style={styles.navIcon}>▤</Text>
          <Text
            style={[
              styles.navText,
              (screen === "Tickets" || screen === "Details" ||
                screen === "Evidence") && styles.activeNavText,
            ]}
          >
            Tickets
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: "#FFFFFF",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  logo: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#2563EB",
  },
  headerSubtitle: {
    color: "#64748B",
    marginTop: 3,
    fontSize: 12,
  },
  errorBanner: {
    backgroundColor: "#FEE2E2",
    padding: 12,
  },
  errorText: {
    color: "#991B1B",
    fontSize: 13,
  },
  retryText: {
    color: "#991B1B",
    fontSize: 13,
    fontWeight: "700",
    marginTop: 6,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },
  pageTitle: {
    fontSize: 25,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 8,
  },
  description: {
    color: "#64748B",
    fontSize: 14,
    marginBottom: 20,
    lineHeight: 21,
  },
  cameraBox: {
    backgroundColor: "#E2E8F0",
    borderRadius: 15,
    padding: 30,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 210,
    marginBottom: 20,
  },
  cameraIcon: {
    fontSize: 38,
    marginBottom: 12,
  },
  cameraTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 8,
  },
  cameraText: {
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: "#2563EB",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 20,
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 15,
  },
  summaryCard: {
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  summaryTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#111827",
    marginBottom: 12,
  },
  summaryText: {
    color: "#475569",
    marginBottom: 8,
    fontSize: 14,
  },
  filterRow: {
    flexDirection: "row",
    marginBottom: 18,
    gap: 8,
  },
  filterButton: {
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "#E2E8F0",
  },
  activeFilter: {
    backgroundColor: "#2563EB",
  },
  filterText: {
    color: "#475569",
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  ticketCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  ticketInfo: {
    flex: 1,
    paddingRight: 8,
  },
  ticketTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#1E293B",
    marginBottom: 5,
  },
  ticketMeta: {
    color: "#64748B",
    fontSize: 12,
  },
  status: {
    overflow: "hidden",
    borderRadius: 7,
    paddingVertical: 6,
    paddingHorizontal: 9,
    fontSize: 11,
    fontWeight: "bold",
    alignSelf: "flex-start",
    marginTop: 10,
  },
  paidStatus: {
    backgroundColor: "#DCFCE7",
    color: "#166534",
  },
  unpaidStatus: {
    backgroundColor: "#FEF3C7",
    color: "#92400E",
  },
  contestedStatus: {
    backgroundColor: "#FEE2E2",
    color: "#991B1B",
  },
  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 35,
  },
  backButton: {
    color: "#2563EB",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 22,
  },
  evidenceBox: {
    backgroundColor: "#E2E8F0",
    borderRadius: 14,
    padding: 25,
    alignItems: "center",
    marginVertical: 20,
  },
  evidencePreview: {
    width: "100%",
    height: 150,
    borderRadius: 10,
    marginBottom: 12,
    backgroundColor: "#CBD5E1",
  },
  fullEvidenceImage: {
    width: "100%",
    height: 420,
    backgroundColor: "#E2E8F0",
    borderRadius: 14,
    marginVertical: 20,
  },
  evidenceTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1E293B",
  },
  evidenceText: {
    color: "#64748B",
    marginTop: 5,
  },
  detailLabel: {
    color: "#64748B",
    fontSize: 12,
    marginBottom: 5,
  },
  detailValue: {
    color: "#1E293B",
    fontSize: 15,
    fontWeight: "600",
    marginBottom: 12,
  },
  line: {
    height: 1,
    backgroundColor: "#E5E7EB",
    marginBottom: 12,
  },
  paymentButton: {
    backgroundColor: "#16A34A",
    padding: 15,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 5,
  },
  unpaidButton: {
    backgroundColor: "#64748B",
  },
  paymentButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  bottomNav: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    paddingVertical: 12,
  },
  navButton: {
    alignItems: "center",
    flex: 1,
  },
  navIcon: {
    fontSize: 21,
    color: "#64748B",
  },
  navText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 3,
  },
  activeNavText: {
    color: "#2563EB",
    fontWeight: "bold",
  },
});

