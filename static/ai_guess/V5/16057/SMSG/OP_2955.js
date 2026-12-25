window.WPP_AI_GUESS.register("V5", "16057", "SMSG", "OP_2955", {
  opcode: "OP_2955",
  parse(bytes) {
    if (bytes.length < 1) return null;
    const fields = (() => {
  const { readU32 } = window.WPP_AI_GUESS.helpers;
  if (bytes.length < 12) return null;
  const dataSize = readU32(bytes, 0);
  const recordId = readU32(bytes, 4);
  const tableHash = readU32(bytes, 8);
  const ascii = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(12)).replace(/[^\x20-\x7E]+/g, " ").trim().slice(0, 90);
  return [["Record ID", `${recordId}`], ["Table / Flags", `0x${tableHash.toString(16).toUpperCase()} (${dataSize}B)`], ["Decoded Text Preview", ascii || "(Binary DB2 Record)"]];
})();
    if (!fields) return null;
    return { title: "SMSG_DB_REPLY [2955 / 0x0B8B] (V5 / Build 16057)", consumed: `${bytes.length} / ${bytes.length} bytes`, fields };
  }
});