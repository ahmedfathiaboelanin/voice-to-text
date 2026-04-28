import jsPDF from "jspdf";


export const exportToPDF = (content,title) => {
    const doc = new jsPDF();
    doc.text(content, 10, 10); // Add content to the PDF.
    doc.save(title + " " + "transcript.pdf"); // Save the PDF with a file name.
};